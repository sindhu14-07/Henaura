import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../services/api.js';
import { formatCurrency, formatPhone, getBalanceStatus } from '../utils/format.js';
import { CardSkeleton, EmptyState } from '../components/ui.jsx';
import { Users, Search, Plus, MapPin, Phone, ChevronRight } from 'lucide-react';
import { useAuth } from '../store/AuthContext.jsx';

export default function CustomerList() {
  const { hasRole } = useAuth();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['customers', search, filter],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '100', sortBy: 'name', sortOrder: 'asc' });
      if (search) params.set('search', search);
      if (filter === 'active') params.set('isActive', 'true');
      if (filter === 'inactive') params.set('isActive', 'false');
      return (await api.get(`/customers?${params}`)).data.data;
    },
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-surface-900">Customers</h1>
        {hasRole('ADMIN', 'MANAGER') && (
          <Link to="/customers/new" className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="w-4 h-4" /> Add
          </Link>
        )}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-700/40" />
          <input
            type="text" placeholder="Search by name, phone, location..."
            className="input pl-10" value={search} onChange={e => setSearch(e.target.value)} id="customer-search"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'active', 'inactive'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${filter === f ? 'bg-brand-500 text-white' : 'bg-surface-100 text-surface-700/70 hover:bg-surface-200'}`}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3"><CardSkeleton count={5} /></div>
      ) : !data?.length ? (
        <EmptyState icon={Users} title="No customers found" message={search ? 'Try a different search term' : 'Add your first customer to get started'}
          action={hasRole('ADMIN', 'MANAGER') && <Link to="/customers/new" className="btn-primary">Add Customer</Link>}
        />
      ) : (
        <div className="space-y-2">
          {data.map(c => {
            const status = getBalanceStatus(c.balance?.balance, c.maxBalanceLimit);
            const bal = parseFloat(c.balance?.balance || 0);
            return (
              <Link key={c.id} to={`/customers/${c.id}`}
                className="card p-4 flex items-center gap-4 hover:border-brand-200 transition-colors group">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-100 to-brand-200 flex items-center justify-center flex-shrink-0">
                  <span className="text-brand-700 font-bold text-sm">{c.name.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-surface-900 truncate">{c.name}</p>
                    {!c.isActive && <span className="badge bg-surface-200 text-surface-700/60 text-[10px]">Inactive</span>}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-surface-700/50 mt-0.5">
                    {c.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{c.location}</span>}
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{formatPhone(c.phone)}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`font-bold text-sm ${bal < 0 ? 'text-emerald-600' : bal > 0 ? 'text-red-600' : 'text-surface-700'}`}>
                    {formatCurrency(Math.abs(bal))}
                  </p>
                  <span className={status.badge + ' text-[10px] mt-1'}>{status.label}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-surface-700/30 group-hover:text-brand-500 transition-colors flex-shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
