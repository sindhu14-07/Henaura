import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../services/api.js';
import { formatCurrency, formatDate, today } from '../utils/format.js';
import { CardSkeleton } from '../components/ui.jsx';
import { useAuth } from '../store/AuthContext.jsx';
import toast from 'react-hot-toast';
import { Egg, Plus } from 'lucide-react';

export default function NeccRates() {
  const { hasRole } = useAuth();
  const qc = useQueryClient();
  const { register, handleSubmit, reset } = useForm({ defaultValues: { date: today(), rate: '', source: 'manual' } });

  const { data: rates, isLoading } = useQuery({
    queryKey: ['necc-rates'],
    queryFn: async () => (await api.get('/necc-rates?limit=30')).data.data,
  });

  const mutation = useMutation({
    mutationFn: (d) => api.post('/necc-rates', { ...d, rate: parseFloat(d.rate) }),
    onSuccess: () => { toast.success('Rate saved!'); reset({ date: today(), rate: '', source: 'manual' }); qc.invalidateQueries({ queryKey: ['necc-rates'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); },
    onError: (err) => toast.error(err.response?.data?.error?.message || 'Failed'),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center">
          <Egg className="w-5 h-5 text-brand-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-surface-900">NECC Rates</h1>
          <p className="text-sm text-surface-700/50">Daily egg rate management</p>
        </div>
      </div>

      {hasRole('ADMIN', 'MANAGER') && (
        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="card p-5 flex flex-col sm:flex-row gap-3" id="rate-form">
          <input type="date" {...register('date')} className="input sm:w-44" />
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-700/40 font-medium">₹</span>
            <input type="number" {...register('rate')} className="input pl-8" placeholder="520.00" step="0.01" inputMode="decimal" />
          </div>
          <button type="submit" className="btn-primary flex items-center gap-2" disabled={mutation.isPending}>
            <Plus className="w-4 h-4" /> {mutation.isPending ? 'Saving...' : 'Set Rate'}
          </button>
        </form>
      )}

      {isLoading ? <CardSkeleton count={5} /> : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-50">
              <tr>
                <th className="text-left px-5 py-3 font-semibold text-surface-700/60">Date</th>
                <th className="text-right px-5 py-3 font-semibold text-surface-700/60">Rate (₹)</th>
                <th className="text-right px-5 py-3 font-semibold text-surface-700/60">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rates?.map(r => (
                <tr key={r.id} className="hover:bg-surface-50/50">
                  <td className="px-5 py-3 font-medium">{formatDate(r.date)}</td>
                  <td className="px-5 py-3 text-right font-bold text-brand-600">{formatCurrency(r.rate)}</td>
                  <td className="px-5 py-3 text-right text-surface-700/50 capitalize">{r.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
