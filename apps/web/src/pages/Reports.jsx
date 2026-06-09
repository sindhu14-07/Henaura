import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api.js';
import { formatCurrency, formatDate } from '../utils/format.js';
import { CardSkeleton, EmptyState } from '../components/ui.jsx';
import { BarChart3, TrendingUp, AlertTriangle, Clock, Download } from 'lucide-react';

const tabs = [
  { id: 'sales', label: 'Sales', icon: TrendingUp },
  { id: 'payments', label: 'Payments', icon: Download },
  { id: 'outstanding', label: 'Outstanding', icon: AlertTriangle },
  { id: 'overdue', label: 'Overdue', icon: Clock },
];

export default function Reports() {
  const [tab, setTab] = useState('sales');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-surface-900">Reports</h1>
          <p className="text-sm text-surface-700/50">Business analytics & insights</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-100 p-1 rounded-xl overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap min-h-[44px] flex-1 justify-center ${
              tab === t.id ? 'bg-white text-surface-900 shadow-sm' : 'text-surface-700/60 hover:text-surface-900'
            }`}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* Date Filter */}
      {(tab === 'sales' || tab === 'payments') && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="label">From</label>
            <input type="date" className="input" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="flex-1">
            <label className="label">To</label>
            <input type="date" className="input" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>
      )}

      {tab === 'sales' && <SalesReport startDate={startDate} endDate={endDate} />}
      {tab === 'payments' && <PaymentsReport startDate={startDate} endDate={endDate} />}
      {tab === 'outstanding' && <OutstandingReport />}
      {tab === 'overdue' && <OverdueReport />}
    </div>
  );
}

function SalesReport({ startDate, endDate }) {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);

  const { data, isLoading } = useQuery({
    queryKey: ['report-sales', startDate, endDate],
    queryFn: async () => (await api.get(`/reports/sales-summary?${params}`)).data.data,
  });

  if (isLoading) return <CardSkeleton count={3} />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4 text-center">
          <p className="text-xs text-surface-700/50">Total Sales</p>
          <p className="text-xl font-bold text-surface-900 mt-1">{data?.totalSales || 0}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-surface-700/50">Total Trays</p>
          <p className="text-xl font-bold text-surface-900 mt-1">{data?.totalTrays || 0}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-surface-700/50">Revenue</p>
          <p className="text-xl font-bold text-brand-600 mt-1">{formatCurrency(data?.totalAmount)}</p>
        </div>
      </div>
      {data?.sales?.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-50">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Date</th>
                <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Customer</th>
                <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Trays</th>
                <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Rate</th>
                <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.sales.map(s => (
                <tr key={s.id} className="hover:bg-surface-50/50">
                  <td className="px-4 py-3">{formatDate(s.date)}</td>
                  <td className="px-4 py-3 font-medium">{s.customer}</td>
                  <td className="px-4 py-3 text-right">{s.trays}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(s.effectiveRate)}</td>
                  <td className="px-4 py-3 text-right font-bold">{formatCurrency(s.saleTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PaymentsReport({ startDate, endDate }) {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);

  const { data, isLoading } = useQuery({
    queryKey: ['report-payments', startDate, endDate],
    queryFn: async () => (await api.get(`/reports/payments-summary?${params}`)).data.data,
  });

  if (isLoading) return <CardSkeleton count={3} />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4 text-center">
          <p className="text-xs text-surface-700/50">Total Payments</p>
          <p className="text-xl font-bold text-surface-900 mt-1">{data?.totalPayments || 0}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-surface-700/50">Amount Collected</p>
          <p className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(data?.totalAmount)}</p>
        </div>
      </div>

      {data?.byMode && Object.keys(data.byMode).length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-semibold mb-3">By Payment Mode</p>
          <div className="space-y-2">
            {Object.entries(data.byMode).map(([mode, amt]) => (
              <div key={mode} className="flex items-center justify-between">
                <span className="text-sm text-surface-700/70">{mode.replace('_', ' ')}</span>
                <span className="text-sm font-bold">{formatCurrency(amt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {data?.payments?.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-50">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Date</th>
                <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Customer</th>
                <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Mode</th>
                <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.payments.map(p => (
                <tr key={p.id} className="hover:bg-surface-50/50">
                  <td className="px-4 py-3">{formatDate(p.date)}</td>
                  <td className="px-4 py-3 font-medium">{p.customer}</td>
                  <td className="px-4 py-3"><span className="badge-blue">{p.paymentMode?.replace('_', ' ')}</span></td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-600">{formatCurrency(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function OutstandingReport() {
  const { data, isLoading } = useQuery({
    queryKey: ['report-outstanding'],
    queryFn: async () => (await api.get('/reports/outstanding')).data.data,
  });

  if (isLoading) return <CardSkeleton count={3} />;

  return (
    <div className="space-y-4">
      <div className="card p-5 border-l-4 border-l-red-500">
        <p className="text-sm text-surface-700/60">Total Outstanding</p>
        <p className="text-3xl font-bold text-red-600 mt-1">{formatCurrency(data?.totalOutstanding)}</p>
        <p className="text-xs text-surface-700/50 mt-1">{data?.count || 0} customers</p>
      </div>

      {data?.customers?.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-50">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Customer</th>
                <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Location</th>
                <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Balance</th>
                <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Limit</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.customers.map(c => {
                const exceeded = c.maxBalanceLimit > 0 && c.balance > c.maxBalanceLimit;
                return (
                  <tr key={c.customerId} className="hover:bg-surface-50/50">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-surface-700/60">{c.location || '—'}</td>
                    <td className={`px-4 py-3 text-right font-bold ${exceeded ? 'text-red-600' : ''}`}>{formatCurrency(c.balance)}</td>
                    <td className="px-4 py-3 text-right">{c.maxBalanceLimit > 0 ? formatCurrency(c.maxBalanceLimit) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function OverdueReport() {
  const { data, isLoading } = useQuery({
    queryKey: ['report-overdue'],
    queryFn: async () => (await api.get('/reports/overdue')).data.data,
  });

  if (isLoading) return <CardSkeleton count={3} />;
  if (!data?.customers?.length) return <EmptyState icon={Clock} title="No overdue customers" message="All customers are within the payment window" />;

  return (
    <div className="space-y-4">
      <div className="card p-5 border-l-4 border-l-orange-500">
        <p className="text-sm text-surface-700/60">Overdue Customers (&gt;{data?.overdueDays} days)</p>
        <p className="text-3xl font-bold text-orange-600 mt-1">{data?.count || 0}</p>
      </div>

      <div className="space-y-2">
        {data.customers.map(c => (
          <div key={c.customerId} className="card p-4 border-l-4 border-l-red-400">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-surface-900">{c.name}</p>
                <p className="text-xs text-surface-700/50">{c.phone}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-red-600">{formatCurrency(c.balance)}</p>
                <p className="text-xs text-red-500 font-medium">{c.daysPending} days overdue</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
