import { Egg, AlertTriangle, Wifi, WifiOff } from 'lucide-react';

/** Skeleton loader block */
export function Skeleton({ className = '', count = 1 }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className={`skeleton h-4 ${className}`} />
  ));
}

/** Card skeleton */
export function CardSkeleton({ count = 3 }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className="card p-5 space-y-3 animate-fade-in">
      <Skeleton className="w-2/3 h-5" />
      <Skeleton className="w-1/2 h-4" />
      <Skeleton className="w-full h-3" />
    </div>
  ));
}

/** Table skeleton */
export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton key={j} className="flex-1 h-10" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Empty state */
export function EmptyState({ icon: Icon = Egg, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-brand-100 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-brand-500" />
      </div>
      <h3 className="text-lg font-semibold text-surface-800 mb-1">{title}</h3>
      <p className="text-sm text-surface-700/60 mb-6 max-w-xs">{message}</p>
      {action}
    </div>
  );
}

/** Error state */
export function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-red-100 flex items-center justify-center mb-4">
        <AlertTriangle className="w-8 h-8 text-red-500" />
      </div>
      <p className="text-surface-700 mb-4">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn-primary">Try Again</button>}
    </div>
  );
}

/** Offline banner */
export function OfflineBanner() {
  return (
    <div className="bg-surface-800 text-white px-4 py-2 text-center text-sm flex items-center justify-center gap-2">
      <WifiOff className="w-4 h-4" /> You are offline. Changes will sync when reconnected.
    </div>
  );
}

/** Stat card */
export function StatCard({ label, value, icon: Icon, color = 'brand', trend }) {
  const colorMap = {
    brand: 'bg-brand-100 text-brand-600',
    red: 'bg-red-100 text-red-600',
    green: 'bg-emerald-100 text-emerald-600',
    blue: 'bg-blue-100 text-blue-600',
    orange: 'bg-orange-100 text-orange-600',
  };
  return (
    <div className="card p-5 animate-slide-up">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-surface-700/60 font-medium">{label}</p>
          <p className="text-2xl font-bold mt-1 text-surface-900">{value}</p>
          {trend && <p className={`text-xs mt-1 font-medium ${trend > 0 ? 'text-emerald-600' : 'text-red-500'}`}>{trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%</p>}
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colorMap[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}

/** Modal */
export function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null;
  const sizes = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-2xl w-full ${sizes[size]} p-6 animate-slide-up max-h-[90vh] overflow-y-auto`}>
        {title && (
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-surface-900">{title}</h2>
            <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-100 flex items-center justify-center text-surface-700/60">✕</button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

/** Confirm dialog */
export function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', danger = false }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-surface-700 text-sm mb-6">{message}</p>
      <div className="flex gap-3">
        <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
        <button onClick={onConfirm} className={`flex-1 ${danger ? 'btn-danger' : 'btn-primary'}`}>{confirmText}</button>
      </div>
    </Modal>
  );
}
