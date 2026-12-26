/* «حجز الدكتور» — closed-app push sender.
 * Reads fresh Firestore notifications/{id} docs (last 30 min, not yet pushSentAt),
 * sends FCM to users/{toUid}.fcmTokens, marks the doc. Idempotent.
 * Secret: FIREBASE_SERVICE_ACCOUNT env = service-account JSON (GitHub Secret).
 * Never prints token values or the key. */
const admin = require('firebase-admin');

const WINDOW_MIN = 30;
const CHANNEL_ID = 'hajz_notifications';

async function main() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || !raw.trim()) {
    console.log('FIREBASE_SERVICE_ACCOUNT secret not set yet — skipping (add it in GitHub repo Settings > Secrets and variables > Actions).');
    return; // graceful: no red failure spam before activation
  }
  let cred;
  try { cred = JSON.parse(raw); } catch { console.error('FIREBASE_SERVICE_ACCOUNT is not valid JSON'); process.exit(1); }
  admin.initializeApp({ credential: admin.credential.cert(cred) });
  const db = admin.firestore();
  const messaging = admin.messaging();

  const since = admin.firestore.Timestamp.fromMillis(Date.now() - WINDOW_MIN * 60 * 1000);
  const snap = await db.collection('notifications')
    .where('createdAt', '>=', since).orderBy('createdAt', 'asc').limit(200).get();
  const pending = snap.docs.filter(d => !d.data().pushSentAt);
  console.log(`notifications in last ${WINDOW_MIN}m: ${snap.size}, pending push: ${pending.length}`);

  let sent = 0, noTokens = 0, failed = 0;
  for (const doc of pending) {
    const n = doc.data();
    const mark = { pushSentAt: admin.firestore.FieldValue.serverTimestamp() };
    try {
      const userSnap = await db.collection('users').doc(String(n.toUid || '')).get();
      const tokens = [...new Set((userSnap.exists && userSnap.data().fcmTokens) || [])].filter(Boolean);
      if (!tokens.length) {
        await doc.ref.update({ ...mark, pushStatus: 'no-tokens', pushSuccess: 0, pushFailure: 0 });
        noTokens++; continue;
      }
      const res = await messaging.sendEachForMulticast({
        tokens,
        notification: { title: n.title || 'حجز الدكتور', body: n.body || '' },
        data: { notificationId: doc.id, bookingId: String(n.bookingId || ''), type: String(n.type || '') },
        android: {
          priority: 'high',
          notification: {
            channelId: CHANNEL_ID,
            sound: 'default',
            defaultVibrateTimings: true,
            visibility: 'public',
            priority: 'max',
          },
        },
      });
      const invalid = [];
      res.responses.forEach((r, i) => {
        const code = r.error && r.error.code;
        if (code === 'messaging/registration-token-not-registered' ||
            code === 'messaging/invalid-registration-token' ||
            code === 'messaging/invalid-argument') invalid.push(tokens[i]);
      });
      if (invalid.length) {
        await db.collection('users').doc(String(n.toUid)).update({
          fcmTokens: admin.firestore.FieldValue.arrayRemove(...invalid),
        }).catch(() => {});
      }
      await doc.ref.update({ ...mark, pushStatus: res.successCount ? 'sent' : 'failed',
        pushSuccess: res.successCount, pushFailure: res.failureCount });
      if (res.successCount) sent++; else failed++;
    } catch (e) {
      console.error(`notification ${doc.id}: send error ${e.code || e.message}`);
      await doc.ref.update({ ...mark, pushStatus: 'error', pushSuccess: 0, pushFailure: 1 }).catch(() => {});
      failed++;
    }
  }
  console.log(`done. sent=${sent} noTokens=${noTokens} failed=${failed}`);
}
main().then(() => process.exit(0)).catch(e => { console.error('fatal:', e.code || e.message); process.exit(1); });
