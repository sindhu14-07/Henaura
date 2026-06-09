import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../services/api.js';
import { formatCurrency } from '../utils/format.js';
import { StatCard, CardSkeleton, ErrorState } from '../components/ui.jsx';
import { ShoppingCart, CreditCard, AlertTriangle, Users, Egg, TrendingUp, Plus } from 'lucide-react';

export default function Dashboard() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/dashboard')).data.data,
  });

  if (error) return <ErrorState message="Failed to load dashboard" onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Dashboard</h1>
          <p className="text-sm text-surface-700/50">Today's overview</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3 overflow-x-auto pb-1">
        <Link to="/sales/new" className="btn-primary flex items-center gap-2 whitespace-nowrap text-sm">
          <Plus className="w-4 h-4" /> New Sale
        </Link>
        <Link to="/payments/new" className="btn-secondary flex items-center gap-2 whitespace-nowrap text-sm">
          <CreditCard className="w-4 h-4" /> Record Payment
        </Link>
      </div>

      {/* Stats Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><CardSkeleton count={4} /></div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Today's Sales" value={data?.today?.sales || 0} icon={ShoppingCart} color="brand" />
          <StatCard label="Trays Sold" value={data?.today?.trays || 0} icon={Egg} color="orange" />
          <StatCard label="Revenue" value={formatCurrency(data?.today?.revenue)} icon={TrendingUp} color="green" />
          <StatCard label="Collected" value={formatCurrency(data?.today?.collected)} icon={CreditCard} color="blue" />
        </div>
      )}

      {/* Second Row */}
      {!isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-surface-700/60">Total Outstanding</p>
              <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-red-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-surface-900">{formatCurrency(data?.outstanding?.total)}</p>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-surface-700/60">Overdue Customers</p>
              <div className="w-9 h-9 rounded-lg bg-orange-100 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-orange-600" />
              </div>
            </div>
            <p className={`text-2xl font-bold ${data?.outstanding?.overdueCount > 0 ? 'text-red-600' : 'text-surface-900'}`}>
              {data?.outstanding?.overdueCount || 0}
            </p>
            {data?.outstanding?.overdueCount > 0 && (
              <Link to="/reports" className="text-xs text-brand-500 font-medium mt-2 inline-block hover:underline">View overdue →</Link>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-surface-700/60">Active Customers</p>
              <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center">
                <Users className="w-4 h-4 text-blue-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-surface-900">{data?.activeCustomers || 0}</p>
          </div>
        </div>
      )}

      {/* NECC Rate Banner */}
      {!isLoading && (
        <div className={`card p-5 border-l-4 ${data?.neccRate ? 'border-l-brand-500' : 'border-l-orange-400 bg-orange-50'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-surface-700/60">Today's NECC Rate</p>
              <p className="text-xl font-bold mt-1">{data?.neccRate ? formatCurrency(data.neccRate) : 'Not Set'}</p>
            </div>
            {!data?.neccRate && (
              <Link to="/necc-rates" className="btn-primary text-sm py-2">Set Rate</Link>
            )}
          </div>
        </div>
      )}

      {/* Week Revenue */}
      {!isLoading && (
        <div className="card p-5">
          <p className="text-sm font-medium text-surface-700/60 mb-1">This Week's Revenue</p>
          <p className="text-2xl font-bold text-surface-900">{formatCurrency(data?.weekRevenue)}</p>
        </div>
      )}
    </div>
  );
}
