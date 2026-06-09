import cron from 'node-cron';
import { sendNotification } from '../services/notificationService.js';
import { formatDecimal } from '../utils/helpers.js';

export function startCronJobs(prisma) {
  // Daily overdue check at 07:00 IST (01:30 UTC)
  cron.schedule('30 1 * * *', async () => {
    console.log('[CRON] Running daily overdue check...');
    try {
      const config = await prisma.systemConfig.findUnique({ where: { key: 'overdueDays' } });
      const overdueDays = config ? parseInt(config.value) : 30;
      const cutoff = new Date();
      cutoff.setUTCDate(cutoff.getUTCDate() - overdueDays);

      const overdue = await prisma.customerBalance.findMany({
        where: { balance: { gt: 0 }, oldestUnpaidDate: { lte: cutoff } },
        include: { customer: true },
      });

      const businessName = process.env.BUSINESS_NAME || 'Muttai Distributors';

      for (const b of overdue) {
        const days = Math.floor((Date.now() - new Date(b.oldestUnpaidDate).getTime()) / 86400000);
        const bal = formatDecimal(b.balance);

        // Admin alert
        const adminMsg = `OVERDUE: ${b.customer.name} has ₹${bal} pending since ${b.oldestUnpaidDate.toISOString().split('T')[0]} (${days} days). Phone: ${b.customer.phone}`;
        console.log('[CRON]', adminMsg);

        // Customer notification
        const custMsg = `Dear ${b.customer.name}, your outstanding balance of ₹${bal} with ${businessName} is overdue by ${days} days. Kindly arrange payment at your earliest convenience.`;
        await sendNotification(prisma, {
          customerId: b.customerId,
          type: 'OVERDUE',
          message: custMsg,
          recipient: b.customer.phone,
        });
      }

      console.log(`[CRON] Overdue check complete. ${overdue.length} customers notified.`);
    } catch (err) {
      console.error('[CRON] Overdue check error:', err);
    }
  });

  // Weekly reminder every Monday at 08:00 IST (02:30 UTC)
  cron.schedule('30 2 * * 1', async () => {
    console.log('[CRON] Running weekly payment reminder...');
    try {
      const businessName = process.env.BUSINESS_NAME || 'Muttai Distributors';
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);

      const balances = await prisma.customerBalance.findMany({
        where: { balance: { gt: 0 } },
        include: { customer: true },
      });

      for (const b of balances) {
        // Skip if payment received in last 7 days
        if (b.lastPaymentDate && new Date(b.lastPaymentDate) >= sevenDaysAgo) continue;

        const bal = formatDecimal(b.balance);
        const msg = `Dear ${b.customer.name}, you have an outstanding balance of ₹${bal} with ${businessName}. Kindly arrange payment at your earliest convenience.`;

        await sendNotification(prisma, {
          customerId: b.customerId,
          type: 'WEEKLY_REMINDER',
          message: msg,
          recipient: b.customer.phone,
        });
      }

      console.log('[CRON] Weekly reminder complete.');
    } catch (err) {
      console.error('[CRON] Weekly reminder error:', err);
    }
  });

  console.log('📅 Cron jobs started (overdue: daily 07:00 IST, reminder: Monday 08:00 IST)');
}
