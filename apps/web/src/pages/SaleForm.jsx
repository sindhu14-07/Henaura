import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api.js';
import { formatCurrency, today, traysToEggs } from '../utils/format.js';
import { ConfirmDialog } from '../components/ui.jsx';
import toast from 'react-hot-toast';
import { ShoppingCart, Calculator } from 'lucide-react';

const schema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  date: z.string().min(1, 'Date is required'),
  trays: z.coerce.number().int().min(1, 'Minimum 1 tray'),
  neccRate: z.coerce.number().positive('Rate must be > 0'),
  rateAdjustment: z.coerce.number().min(-50).max(50),
  notes: z.string().optional(),
});

export default function SaleForm() {
  const qc = useQueryClient();
  const [dupConfirm, setDupConfirm] = useState(false);
  const [pendingData, setPendingData] = useState(null);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { date: today(), trays: '', neccRate: '', rateAdjustment: 0, notes: '' },
  });

  const trays = watch('trays');
  const neccRate = watch('neccRate');
  const adj = watch('rateAdjustment');
  const effectiveRate = (parseFloat(neccRate) || 0) + (parseFloat(adj) || 0);
  const total = (parseInt(trays) || 0) * effectiveRate;

  const { data: customers } = useQuery({
    queryKey: ['customers-list'],
    queryFn: async () => (await api.get('/customers?limit=100&isActive=true')).data.data,
  });

  const { data: todayRate } = useQuery({
    queryKey: ['necc-rate-today'],
    queryFn: async () => (await api.get('/necc-rates/today')).data,
  });

  const mutation = useMutation({
    mutationFn: (data) => api.post('/transactions/sale', data),
    onSuccess: () => {
      toast.success('Sale recorded!');
      reset({ date: today(), trays: '', neccRate: todayRate?.data?.rate || '', rateAdjustment: 0, notes: '' });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['transactions'] });
    },
    onError: (err) => {
      const errData = err.response?.data?.error;
      if (errData?.details?.duplicateWarning) {
        setPendingData({ ...pendingData, confirmDuplicate: true });
        setDupConfirm(true);
      } else {
        toast.error(errData?.message || 'Failed to record sale');
      }
    },
  });

  const onSubmit = (data) => {
    const payload = {
      ...data,
      trays: parseInt(data.trays),
      neccRate: parseFloat(data.neccRate),
      rateAdjustment: parseFloat(data.rateAdjustment) || 0,
      idempotencyKey: crypto.randomUUID(),
    };
    setPendingData(payload);
    mutation.mutate(payload);
  };

  return (
    <div className="max-w-lg mx-auto animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center">
          <ShoppingCart className="w-5 h-5 text-brand-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-surface-900">New Sale</h1>
          <p className="text-sm text-surface-700/50">Record egg sale to customer</p>
        </div>
      </div>

      {!todayRate?.data && (
        <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-xl text-sm text-orange-700 flex items-center gap-2">
          ⚠️ No NECC rate set for today. Enter rate manually.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-5" id="sale-form">
        <div>
          <label className="label">Customer *</label>
          <select {...register('customerId')} className="input" id="sale-customer">
            <option value="">Select customer...</option>
            {customers?.map(c => <option key={c.id} value={c.id}>{c.name} — {c.location}</option>)}
          </select>
          {errors.customerId && <p className="text-red-500 text-xs mt-1">{errors.customerId.message}</p>}
        </div>

        <div>
          <label className="label">Date *</label>
          <input type="date" {...register('date')} className="input" id="sale-date" />
          {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
        </div>

        <div>
          <label className="label">Trays *</label>
          <input type="number" inputMode="numeric" {...register('trays')} className="input" placeholder="10" id="sale-trays" min="1" />
          {trays > 0 && <p className="text-xs text-surface-700/50 mt-1">{traysToEggs(parseInt(trays))} eggs</p>}
          {errors.trays && <p className="text-red-500 text-xs mt-1">{errors.trays.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">NECC Rate (₹) *</label>
            <input type="number" inputMode="decimal" {...register('neccRate')} className="input" placeholder="520" id="sale-rate" step="0.01" />
            {errors.neccRate && <p className="text-red-500 text-xs mt-1">{errors.neccRate.message}</p>}
          </div>
          <div>
            <label className="label">Adjustment (₹)</label>
            <input type="number" inputMode="decimal" {...register('rateAdjustment')} className="input" placeholder="0" id="sale-adj" step="0.01" />
            {errors.rateAdjustment && <p className="text-red-500 text-xs mt-1">{errors.rateAdjustment.message}</p>}
          </div>
        </div>

        {/* Live calculation */}
        <div className="bg-surface-50 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm text-surface-700/60">
            <Calculator className="w-4 h-4" /> Calculation Preview
          </div>
          <div className="flex justify-between text-sm">
            <span>Effective Rate</span>
            <span className={`font-semibold ${effectiveRate <= 0 ? 'text-red-500' : ''}`}>{formatCurrency(effectiveRate)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Total ({parseInt(trays) || 0} × {formatCurrency(effectiveRate)})</span>
            <span className="font-bold text-lg text-surface-900">{formatCurrency(total)}</span>
          </div>
        </div>

        <div>
          <label className="label">Notes</label>
          <textarea {...register('notes')} className="input min-h-[80px] resize-none" placeholder="Optional notes..." id="sale-notes" />
        </div>

        <button type="submit" className="btn-primary w-full text-base" disabled={mutation.isPending || effectiveRate <= 0} id="sale-submit">
          {mutation.isPending ? 'Recording...' : `Record Sale — ${formatCurrency(total)}`}
        </button>
      </form>

      <ConfirmDialog
        isOpen={dupConfirm}
        onClose={() => setDupConfirm(false)}
        onConfirm={() => { setDupConfirm(false); mutation.mutate(pendingData); }}
        title="Duplicate Sale"
        message="A sale already exists for this customer on this date. Create another?"
        confirmText="Yes, Create"
      />
    </div>
  );
}
