import { isDNDWindow, getISTDate } from '../utils/helpers.js';

/**
 * Notification Service
 * Handles WhatsApp + SMS delivery with DND, dedup, and retry logic.
 */

/**
 * Send notification with full pipeline: DND check → dedup → WhatsApp → fallback SMS → log
 */
export async function sendNotification(prisma, { customerId, type, message, recipient }) {
  // DND check
  if (isDNDWindow()) {
    await logNotification(prisma, { customerId, type, channel: 'WHATSAPP', status: 'SKIPPED', message, recipient, failReason: 'DND window' });
    return;
  }

  // Dedup: max 1 per customer per type per day
  const today = getISTDate();
  const existing = await prisma.notification.findFirst({
    where: {
      customerId,
      type,
      status: { in: ['SENT', 'QUEUED'] },
      createdAt: { gte: new Date(`${today}T00:00:00Z`) },
    },
  });

  if (existing) {
    return; // Already sent/queued today
  }

  // Try WhatsApp first
  let sent = await trySendWhatsApp(message, recipient);
  if (sent) {
    await logNotification(prisma, { customerId, type, channel: 'WHATSAPP', status: 'SENT', message, recipient });
    return;
  }

  // Retry WhatsApp after 5 min (simplified: immediate retry in production would use a queue)
  await delay(300000); // 5 minutes
  sent = await trySendWhatsApp(message, recipient);
  if (sent) {
    await logNotification(prisma, { customerId, type, channel: 'WHATSAPP', status: 'SENT', message, recipient, retryCount: 1 });
    return;
  }

  // Fallback to SMS
  sent = await trySendSMS(message, recipient);
  if (sent) {
    await logNotification(prisma, { customerId, type, channel: 'SMS', status: 'SENT', message, recipient });
    return;
  }

  // All failed
  await logNotification(prisma, { customerId, type, channel: 'SMS', status: 'FAILED', message, recipient, failReason: 'All channels failed' });
}

/**
 * Send balance exceeded notification
 */
export async function sendBalanceExceededNotification(prisma, customer, balance) {
  const limit = parseFloat(customer.maxBalanceLimit.toString());
  if (limit === 0) return; // 0 means no limit

  if (balance > limit) {
    const businessName = process.env.BUSINESS_NAME || 'Muttai Distributors';
    const adminPhone = process.env.BUSINESS_PHONE || '';

    // To customer
    const customerMsg = `Dear ${customer.name}, your outstanding balance with ${businessName} is ₹${balance.toFixed(2)}, which exceeds your credit limit of ₹${limit.toFixed(2)}. Please make a payment soon. Contact: ${adminPhone}`;
    sendNotification(prisma, {
      customerId: customer.id,
      type: 'BALANCE_EXCEEDED',
      message: customerMsg,
      recipient: customer.phone,
    }).catch(err => console.error('Notification error:', err));

    // To admin
    const adminMsg = `ALERT: ${customer.name} balance ₹${balance.toFixed(2)} exceeds limit ₹${limit.toFixed(2)}. Phone: ${customer.phone}`;
    // In a real app, query admin users and send to each
    console.log('ADMIN ALERT:', adminMsg);
  }
}

async function trySendWhatsApp(message, recipient) {
  if (!process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
    console.log(`[WhatsApp MOCK] To: ${recipient} | ${message}`);
    return true; // Mock success in dev
  }

  try {
    const url = `${process.env.WHATSAPP_API_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient.replace('+', ''),
        type: 'text',
        text: { body: message },
      }),
    });
    return response.ok;
  } catch (err) {
    console.error('WhatsApp send error:', err.message);
    return false;
  }
}

async function trySendSMS(message, recipient) {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    console.log(`[SMS MOCK] To: ${recipient} | ${message}`);
    return true; // Mock success in dev
  }

  try {
    const { default: twilio } = await import('twilio');
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: recipient,
    });
    return true;
  } catch (err) {
    console.error('SMS send error:', err.message);
    return false;
  }
}

async function logNotification(prisma, { customerId, type, channel, status, message, recipient, retryCount = 0, failReason = null }) {
  await prisma.notification.create({
    data: {
      customerId,
      type,
      channel,
      status,
      message,
      recipient,
      retryCount,
      failReason,
      sentAt: status === 'SENT' ? new Date() : null,
    },
  });
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
