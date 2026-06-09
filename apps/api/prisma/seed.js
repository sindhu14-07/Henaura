import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Seeding database...');

  // System config defaults
  await prisma.systemConfig.upsert({ where: { key: 'overdueDays' }, update: {}, create: { key: 'overdueDays', value: '30' } });
  await prisma.systemConfig.upsert({ where: { key: 'defaultMaxBalanceLimit' }, update: {}, create: { key: 'defaultMaxBalanceLimit', value: '0' } });

  // Admin user
  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@1234', 12);
  const admin = await prisma.user.upsert({
    where: { email: process.env.ADMIN_EMAIL || 'admin@muttai.com' },
    update: {
      passwordHash: adminHash,
    },
    create: {
      name: process.env.ADMIN_NAME || 'Admin',
      email: process.env.ADMIN_EMAIL || 'admin@muttai.com',
      phone: process.env.ADMIN_PHONE || '+919876543210',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });
  console.log('  ✅ Admin user created:', admin.email);

  // Sample customers
  const customers = [
    { name: 'Lakshmi Stores', phone: '+919876543201', location: 'RS Puram', maxBalanceLimit: 50000 },
    { name: 'Anbu Supermarket', phone: '+919876543202', location: 'Gandhipuram', maxBalanceLimit: 30000 },
    { name: 'Murugan Bakery', phone: '+919876543203', location: 'Saibaba Colony', maxBalanceLimit: 20000 },
  ];

  const created = [];
  for (const c of customers) {
    const cust = await prisma.customer.upsert({
      where: { phone: c.phone }, update: {},
      create: { ...c, maxBalanceLimit: c.maxBalanceLimit },
    });
    await prisma.customerBalance.upsert({
      where: { customerId: cust.id }, update: {},
      create: { customerId: cust.id, balance: 0 },
    });
    created.push(cust);
    console.log('  ✅ Customer:', cust.name);
  }

  // NECC rates for last 5 days
  for (let i = 0; i < 5; i++) {
    const d = new Date(); d.setUTCDate(d.getUTCDate() - i); d.setUTCHours(0, 0, 0, 0);
    const rate = 500 + Math.round(Math.random() * 50);
    await prisma.neccRate.upsert({ where: { date: d }, update: {}, create: { date: d, rate, source: 'seed' } });
  }
  console.log('  ✅ NECC rates seeded');

  // Sample transactions (10 total)
  const txData = [
    { cIdx: 0, type: 'SALE', daysAgo: 25, trays: 10, neccRate: 520, adj: 0 },
    { cIdx: 0, type: 'SALE', daysAgo: 18, trays: 8, neccRate: 510, adj: -10 },
    { cIdx: 0, type: 'PAYMENT', daysAgo: 15, amount: 3000, mode: 'CASH' },
    { cIdx: 0, type: 'SALE', daysAgo: 5, trays: 12, neccRate: 530, adj: 0 },
    { cIdx: 1, type: 'SALE', daysAgo: 20, trays: 15, neccRate: 515, adj: 10 },
    { cIdx: 1, type: 'PAYMENT', daysAgo: 10, amount: 5000, mode: 'UPI' },
    { cIdx: 1, type: 'SALE', daysAgo: 3, trays: 6, neccRate: 525, adj: -5 },
    { cIdx: 2, type: 'SALE', daysAgo: 30, trays: 20, neccRate: 500, adj: 0 },
    { cIdx: 2, type: 'PAYMENT', daysAgo: 20, amount: 8000, mode: 'BANK_TRANSFER', ref: 'TXN123456' },
    { cIdx: 2, type: 'SALE', daysAgo: 2, trays: 5, neccRate: 535, adj: 5 },
  ];

  for (const tx of txData) {
    const d = new Date(); d.setUTCDate(d.getUTCDate() - tx.daysAgo); d.setUTCHours(0, 0, 0, 0);
    const cust = created[tx.cIdx];
    if (tx.type === 'SALE') {
      const eff = tx.neccRate + tx.adj;
      const total = tx.trays * eff;
      await prisma.transaction.create({
        data: { customerId: cust.id, type: 'SALE', date: d, trays: tx.trays, neccRate: tx.neccRate, rateAdjustment: tx.adj, effectiveRate: eff, saleTotal: total, createdById: admin.id },
      });
    } else {
      await prisma.transaction.create({
        data: { customerId: cust.id, type: 'PAYMENT', date: d, amount: tx.amount, paymentMode: tx.mode, referenceNo: tx.ref || null, createdById: admin.id },
      });
    }
  }
  console.log('  ✅ 10 transactions created');

  // Recompute balances
  for (const cust of created) {
    const txs = await prisma.transaction.findMany({ where: { customerId: cust.id, isVoid: false }, orderBy: { date: 'asc' } });
    let totalSales = 0, totalPayments = 0, lastSale = null, lastPay = null;
    const sales = [];
    for (const t of txs) {
      if (t.type === 'SALE') { const a = parseFloat(t.saleTotal.toString()); totalSales += a; lastSale = t.date; sales.push({ date: t.date, remaining: a }); }
      else { totalPayments += parseFloat(t.amount.toString()); lastPay = t.date; }
    }
    const bal = Math.round((totalSales - totalPayments) * 100) / 100;
    let rem = totalPayments, oldest = null;
    for (const s of sales) { if (rem >= s.remaining) { rem -= s.remaining; } else { s.remaining -= rem; rem = 0; } if (s.remaining > 0 && !oldest) oldest = s.date; }
    if (bal <= 0) oldest = null;
    await prisma.customerBalance.update({ where: { customerId: cust.id }, data: { balance: bal, lastSaleDate: lastSale, lastPaymentDate: lastPay, oldestUnpaidDate: oldest } });
    console.log(`  💰 ${cust.name}: ₹${bal}`);
  }

  console.log('\n✨ Seeding complete!');
}

seed().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
