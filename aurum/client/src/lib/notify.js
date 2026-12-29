import { MAIL_KEY } from './shop';

/* Emails the shop's owner about a contact message. The message is already saved by then,
   so a failure here is only logged and the visitor is not troubled with it. */
export async function notifyOwner({ name, email, subject, message }) {
  if (!MAIL_KEY || import.meta.env.VITE_DEMO) return;
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      keepalive: true, // still sent if the visitor leaves the page straight away
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: MAIL_KEY, from_name: 'AURUM website', replyto: email,
        subject: `AURUM message from ${name}${subject ? `: ${subject}` : ''}`,
        name, email, message,
      }),
    });
    if (!res.ok) throw new Error(`answered ${res.status}`);
  } catch (err) { console.warn('The email notification was not sent:', err.message); }
}
