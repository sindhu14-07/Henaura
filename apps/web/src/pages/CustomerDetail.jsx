import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api.js';
import { formatCurrency, formatDate, formatPhone, getBalanceStatus } from '../utils/format.js';
import { CardSkeleton, ErrorState } from '../components/ui.jsx';
import { ArrowLeft, MapPin, Phone, FileText, Download, FileType } from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { StatementPDF } from '../components/PDFBill.jsx';

export default function CustomerDetail() {
  const { id } = useParams();

  const { data: customer, isLoading, error } = useQuery({
    queryKey: ['customer', id],
    queryFn: async () => (await api.get(`/customers/${id}`)).data.data,
  });

  const { data: ledger, isLoading: ledgerLoading } = useQuery({
    queryKey: ['ledger', id],
    queryFn: async () => (await api.get(`/customers/${id}/ledger?limit=100`)).data.data,
  });

  if (error) return <ErrorState message="Customer not found" />;

  const bal = parseFloat(customer?.balance?.balance || 0);
  const status = customer ? getBalanceStatus(bal, customer.maxBalanceLimit) : {};

  const handleExport = async () => {
    try {
      const resp = await api.get(`/reports/export/excel?customerId=${id}`, { responseType: 'blob' });
      const url = URL.createObjectURL(resp.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${customer.name}_ledger.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* silent */ }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <Link to="/customers" className="flex items-center gap-2 text-sm text-surface-700/60 hover:text-brand-500 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Customers
      </Link>

      {isLoading ? <CardSkeleton count={2} /> : customer && (
        <>
          {/* Header Card */}
          <div className="card p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center">
                  <span className="text-white font-bold text-xl">{customer.name.charAt(0)}</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-surface-900">{customer.name}</h1>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-surface-700/50 mt-1">
                    {customer.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{customer.location}</span>}
                    <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{formatPhone(customer.phone)}</span>
                  </div>
                </div>
              </div>
              <span className={status.badge}>{status.label}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              <div className="bg-surface-50 rounded-xl p-3">
                <p className="text-xs text-surface-700/50">Balance</p>
                <p className={`text-lg font-bold ${bal < 0 ? 'text-emerald-600' : bal > 0 ? 'text-red-600' : 'text-surface-900'}`}>
                  {formatCurrency(Math.abs(bal))}
                </p>
              </div>
              <div className="bg-surface-50 rounded-xl p-3">
                <p className="text-xs text-surface-700/50">Credit Limit</p>
                <p className="text-lg font-bold">{customer.maxBalanceLimit > 0 ? formatCurrency(customer.maxBalanceLimit) : 'None'}</p>
              </div>
              <div className="bg-surface-50 rounded-xl p-3">
                <p className="text-xs text-surface-700/50">Last Sale</p>
                <p className="text-sm font-semibold">{customer.balance?.lastSaleDate ? formatDate(customer.balance.lastSaleDate) : '—'}</p>
              </div>
              <div className="bg-surface-50 rounded-xl p-3">
                <p className="text-xs text-surface-700/50">Last Payment</p>
                <p className="text-sm font-semibold">{customer.balance?.lastPaymentDate ? formatDate(customer.balance.lastPaymentDate) : '—'}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Link to={`/sales/new?customer=${id}`} className="btn-primary flex items-center gap-2 text-sm flex-1 justify-center">
              New Sale
            </Link>
            <Link to={`/payments/new?customer=${id}`} className="btn-secondary flex items-center gap-2 text-sm flex-1 justify-center">
              Record Payment
            </Link>
            <PDFDownloadLink
              document={<StatementPDF customer={customer} ledger={ledger} />}
              fileName={`${customer.name.replace(/\s+/g, '_')}_statement.pdf`}
              className="btn-secondary flex items-center gap-2 text-sm"
              title="Download PDF"
            >
              {({ loading }) => (loading ? 'Loading...' : <FileType className="w-4 h-4" />)}
            </PDFDownloadLink>
            <button onClick={handleExport} className="btn-secondary flex items-center gap-2 text-sm" title="Export Excel">
              <Download className="w-4 h-4" />
            </button>
          </div>

          {/* Ledger */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b flex items-center justify-between">
              <h2 className="font-semibold text-surface-900 flex items-center gap-2">
                <FileText className="w-4 h-4" /> Transaction Ledger
              </h2>
            </div>
            {ledgerLoading ? (
              <div className="p-5"><CardSkeleton count={3} /></div>
            ) : !ledger?.length ? (
              <p className="p-8 text-center text-surface-700/50">No transactions yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-50">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Date</th>
                      <th className="text-left px-4 py-3 font-semibold text-surface-700/60">Type</th>
                      <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Trays</th>
                      <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Rate</th>
                      <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Amount</th>
                      <th className="text-right px-4 py-3 font-semibold text-surface-700/60">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {ledger.map((t, i) => (
                      <tr key={t.id || i} className="hover:bg-surface-50/50 transition-colors">
                        <td className="px-4 py-3">{formatDate(t.date)}</td>
                        <td className="px-4 py-3">
                          <span className={`badge ${t.type === 'SALE' ? 'badge-orange' : 'badge-green'}`}>{t.type}</span>
                        </td>
                        <td className="px-4 py-3 text-right">{t.trays || '—'}</td>
                        <td className="px-4 py-3 text-right">{t.effectiveRate ? formatCurrency(t.effectiveRate) : '—'}</td>
                        <td className={`px-4 py-3 text-right font-semibold ${t.type === 'SALE' ? 'text-red-600' : 'text-emerald-600'}`}>
                          {t.type === 'SALE' ? formatCurrency(t.saleTotal) : formatCurrency(t.amount)}
                        </td>
                        <td className={`px-4 py-3 text-right font-bold ${t.runningBalance < 0 ? 'text-emerald-600' : 'text-surface-900'}`}>
                          {formatCurrency(t.runningBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
