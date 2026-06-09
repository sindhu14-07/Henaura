import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import api from '../services/api.js';
import { CardSkeleton } from '../components/ui.jsx';
import toast from 'react-hot-toast';
import { Settings, Save } from 'lucide-react';

const configFields = [
  { key: 'overdueDays', label: 'Overdue Threshold (days)', type: 'number', description: 'Number of days after which unpaid balances are marked overdue' },
  { key: 'defaultMaxBalanceLimit', label: 'Default Max Balance Limit (₹)', type: 'number', description: 'Default credit limit for new customers (0 = no limit)' },
];

export default function SystemSettings() {
  const qc = useQueryClient();
  const [values, setValues] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['system-config'],
    queryFn: async () => (await api.get('/config')).data.data,
  });

  useEffect(() => {
    if (data) setValues(data);
  }, [data]);

  const mutation = useMutation({
    mutationFn: ({ key, value }) => api.put('/config', { key, value: String(value) }),
    onSuccess: () => { toast.success('Setting saved!'); qc.invalidateQueries({ queryKey: ['system-config'] }); },
    onError: (err) => toast.error(err.response?.data?.error?.message || 'Failed'),
  });

  const handleSave = (key) => {
    mutation.mutate({ key, value: values[key] });
  };

  return (
    <div className="max-w-lg mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-surface-200 flex items-center justify-center">
          <Settings className="w-5 h-5 text-surface-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-surface-900">System Settings</h1>
          <p className="text-sm text-surface-700/50">Configure system-wide defaults</p>
        </div>
      </div>

      {isLoading ? <CardSkeleton count={2} /> : (
        <div className="space-y-4">
          {configFields.map(f => (
            <div key={f.key} className="card p-5 space-y-3">
              <div>
                <label className="label">{f.label}</label>
                <p className="text-xs text-surface-700/50">{f.description}</p>
              </div>
              <div className="flex gap-3">
                <input
                  type={f.type} className="input flex-1"
                  value={values[f.key] || ''}
                  onChange={e => setValues(p => ({ ...p, [f.key]: e.target.value }))}
                  inputMode="numeric"
                />
                <button onClick={() => handleSave(f.key)} className="btn-primary flex items-center gap-2" disabled={mutation.isPending}>
                  <Save className="w-4 h-4" /> Save
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card p-5 bg-surface-50">
        <h3 className="font-semibold text-surface-900 mb-2">About</h3>
        <div className="space-y-1 text-sm text-surface-700/60">
          <p><strong>System:</strong> Muttai Distribution Management</p>
          <p><strong>Version:</strong> 1.0.0</p>
          <p><strong>Region:</strong> Coimbatore, Tamil Nadu</p>
          <p><strong>Egg Calculation:</strong> 1 tray = 30 eggs</p>
        </div>
      </div>
    </div>
  );
}
