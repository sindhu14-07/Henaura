import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api.js';
import { formatCurrency, today } from '../utils/format.js';
import { ConfirmDialog } from '../components/ui.jsx';
import toast from 'react-hot-toast';
import { CreditCard } from 'lucide-react';

const schema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  date: z.string().min(1, 'Date is required'),
  amount: z.coerce.number().positive('Amount must be > 0'),
  paymentMode: z.enum(['CASH', 'CHEQUE', 'BANK_TRANSFER', 'UPI', 'OTHER'], { required_error: 'Select payment mode' }),
  referenceNo: z.string().optional(),
  notes: z.string().optional(),
});

export default function PaymentForm() {
  const qc = useQueryClient();
  const [advConfirm, setAdvConfirm] = useState(false);
  const [pendingData, setPendingData] = useState(null);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { date: today(), amount: '', paymentMode: '', notes: '' },
  });

  const customerId = watch('customerId');
  const paymentMode = watch('paymentMode');
  const needsRef = ['CHEQUE', 'BANK_TRANSFER'].includes(paymentMode);

  const { data: customers } = useQuery({
    queryKey: ['customers-list'],
    queryFn: async () => (await api.get('/customers?limit=100&isActive=true')).data.data,
  });

  const selectedCustomer = customers?.find(c => c.id === customerId);
  const currentBalance = selectedCustomer?.balance?.balance || 0;

  const mutation = useMutation({
    mutationFn: (data) => api.post('/transactions/payment', data),
    onSuccess: () => {
      toast.success('Payment recorded!');
      reset({ date: today(), amount: '', paymentMode: '', notes: '' });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['customers-list'] });
    },
    onError: (err) => {
      const errData = err.response?.data?.error;
      if (errData?.details?.advanceWarning) {
        setAdvConfirm(true);
      } else {
        toast.error(errData?.message || 'Failed to record payment');
      }
    },
  });

  const onSubmit = (data) => {
    const payload = {
      ...data,
      amount: parseFloat(data.amount),
      idempotencyKey: crypto.randomUUID(),
    };
    setPendingData(payload);
    mutation.mutate(payload);
  };

  return (
    <div className="max-w-lg mx-auto animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
          <CreditCard className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-surface-900">Record Payment</h1>
          <p className="text-sm text-surface-700/50">Receive payment from customer</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-5" id="payment-form">
        <div>
          <label className="label">Customer *</label>
          <select {...register('customerId')} className="input" id="pay-customer">
            <option value="">Select customer...</option>
            {customers?.map(c => (
              <option key={c.id} value={c.id}>{c.name} — Balance: {formatCurrency(c.balance?.balance)}</option>
            ))}
          </select>
          {errors.customerId && <p className="text-red-500 text-xs mt-1">{errors.customerId.message}</p>}
        </div>

        {selectedCustomer && (
          <div className={`p-3 rounded-xl text-sm font-medium ${currentBalance < 0 ? 'bg-emerald-50 text-emerald-700' : currentBalance > 0 ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
            Current Balance: {formatCurrency(currentBalance)}
            {currentBalance < 0 && ' (Advance)'}
          </div>
        )}

        <div>
          <label className="label">Date *</label>
          <input type="date" {...register('date')} className="input" id="pay-date" />
        </div>

        <div>
          <label className="label">Amount (₹) *</label>
          <input type="number" inputMode="decimal" {...register('amount')} className="input text-xl font-bold" placeholder="0.00" id="pay-amount" step="0.01" min="0.01" />
          {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>}
        </div>

        <div>
          <label className="label">Payment Mode *</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {['CASH', 'UPI', 'CHEQUE', 'BANK_TRANSFER', 'OTHER'].map(mode => (
              <label key={mode} className={`flex items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all text-sm font-medium min-h-[44px] ${paymentMode === mode ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-surface-200 hover:border-surface-700/20'}`}>
                <input type="radio" {...register('paymentMode')} value={mode} className="sr-only" />
                {mode.replace('_', ' ')}
              </label>
            ))}
          </div>
          {errors.paymentMode && <p className="text-red-500 text-xs mt-1">{errors.paymentMode.message}</p>}
        </div>

        {needsRef && (
          <div>
            <label className="label">Reference No. *</label>
            <input {...register('referenceNo')} className="input" placeholder="Cheque/Transaction ID" id="pay-ref" />
          </div>
        )}

        <div>
          <label className="label">Notes</label>
          <textarea {...register('notes')} className="input min-h-[80px] resize-none" placeholder="Optional notes..." />
        </div>

        <button type="submit" className="btn-primary w-full text-base" disabled={mutation.isPending} id="pay-submit">
          {mutation.isPending ? 'Recording...' : 'Record Payment'}
        </button>
      </form>

      <ConfirmDialog
        isOpen={advConfirm}
        onClose={() => setAdvConfirm(false)}
        onConfirm={() => { setAdvConfirm(false); mutation.mutate({ ...pendingData, confirmAdvance: true }); }}
        title="Advance Payment"
        message="This payment exceeds the outstanding balance. The excess will be recorded as an advance. Continue?"
        confirmText="Yes, Record"
      />
    </div>
  );
}
