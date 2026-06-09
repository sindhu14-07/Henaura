import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../services/api.js';
import { CardSkeleton, Modal, ConfirmDialog } from '../components/ui.jsx';
import toast from 'react-hot-toast';
import { UserCog, Plus, Shield, Edit, Trash2 } from 'lucide-react';

const roleBadge = { ADMIN: 'badge-red', MANAGER: 'badge-orange', WORKER: 'badge-blue' };

export default function UserManagement() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data.data,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/users/${id}`),
    onSuccess: () => { toast.success('User deactivated'); qc.invalidateQueries({ queryKey: ['users'] }); setDeleting(null); },
    onError: (err) => toast.error(err.response?.data?.error?.message || 'Failed'),
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
            <UserCog className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-surface-900">User Management</h1>
            <p className="text-sm text-surface-700/50">Manage system users & roles</p>
          </div>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      {isLoading ? <CardSkeleton count={3} /> : (
        <div className="space-y-2">
          {users?.map(u => (
            <div key={u.id} className="card p-4 flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${u.isActive ? 'bg-gradient-to-br from-brand-100 to-brand-200' : 'bg-surface-200'}`}>
                <span className={`font-bold text-sm ${u.isActive ? 'text-brand-700' : 'text-surface-700/50'}`}>{u.name.charAt(0)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={`font-semibold truncate ${u.isActive ? 'text-surface-900' : 'text-surface-700/50'}`}>{u.name}</p>
                  {!u.isActive && <span className="badge bg-surface-200 text-surface-700/50 text-[10px]">Inactive</span>}
                </div>
                <p className="text-xs text-surface-700/50">{u.email}</p>
              </div>
              <span className={roleBadge[u.role]}>{u.role}</span>
              <div className="flex gap-1">
                <button onClick={() => { setEditing(u); setShowForm(true); }} className="w-9 h-9 rounded-lg hover:bg-surface-100 flex items-center justify-center text-surface-700/50 hover:text-brand-500">
                  <Edit className="w-4 h-4" />
                </button>
                {u.isActive && (
                  <button onClick={() => setDeleting(u)} className="w-9 h-9 rounded-lg hover:bg-red-50 flex items-center justify-center text-surface-700/50 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <UserFormModal isOpen={showForm} onClose={() => setShowForm(false)} user={editing} />

      <ConfirmDialog isOpen={!!deleting} onClose={() => setDeleting(null)}
        onConfirm={() => deleteMutation.mutate(deleting?.id)}
        title="Deactivate User" message={`Are you sure you want to deactivate ${deleting?.name}?`}
        confirmText="Deactivate" danger
      />
    </div>
  );
}

function UserFormModal({ isOpen, onClose, user }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'WORKER' });

  useState(() => {
    if (user) setForm({ name: user.name, email: user.email, phone: user.phone || '', password: '', role: user.role });
    else setForm({ name: '', email: '', phone: '', password: '', role: 'WORKER' });
  }, [user]);

  const mutation = useMutation({
    mutationFn: (data) => user ? api.put(`/users/${user.id}`, data) : api.post('/users', data),
    onSuccess: () => { toast.success(user ? 'User updated' : 'User created'); qc.invalidateQueries({ queryKey: ['users'] }); onClose(); },
    onError: (err) => toast.error(err.response?.data?.error?.message || 'Failed'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = { ...form };
    if (user && !data.password) delete data.password;
    mutation.mutate(data);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={user ? 'Edit User' : 'Add User'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Name</label>
          <input className="input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className="input" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Phone (+91...)</label>
          <input className="input" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+919876543210" required />
        </div>
        <div>
          <label className="label">{user ? 'New Password (leave blank to keep)' : 'Password'}</label>
          <input type="password" className="input" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} {...(!user && { required: true })} minLength={8} />
        </div>
        <div>
          <label className="label">Role</label>
          <div className="grid grid-cols-3 gap-2">
            {['ADMIN', 'MANAGER', 'WORKER'].map(role => (
              <label key={role} className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all text-sm font-medium min-h-[44px] ${form.role === role ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-surface-200'}`}>
                <input type="radio" name="role" value={role} checked={form.role === role} onChange={() => setForm(p => ({ ...p, role }))} className="sr-only" />
                <Shield className="w-4 h-4" /> {role}
              </label>
            ))}
          </div>
        </div>
        <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving...' : (user ? 'Update User' : 'Create User')}
        </button>
      </form>
    </Modal>
  );
}
