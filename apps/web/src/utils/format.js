/** Format number as Indian Rupees */
export const formatCurrency = (val) => {
  if (val === null || val === undefined) return '₹0.00';
  const n = typeof val === 'string' ? parseFloat(val) : val;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(n);
};

/** Format date as DD/MM/YYYY */
export const formatDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

/** Format date as YYYY-MM-DD for inputs */
export const toInputDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

/** Get today in YYYY-MM-DD */
export const today = () => new Date().toISOString().split('T')[0];

/** Balance status info */
export const getBalanceStatus = (balance, maxLimit) => {
  const bal = parseFloat(balance) || 0;
  const limit = parseFloat(maxLimit) || 0;
  if (bal < 0) return { label: 'Advance', color: 'green', badge: 'badge-green' };
  if (bal === 0) return { label: 'Clear', color: 'blue', badge: 'badge-blue' };
  if (limit > 0 && bal > limit) return { label: 'Exceeded', color: 'red', badge: 'badge-red' };
  if (limit > 0 && bal > limit * 0.7) return { label: 'Warning', color: 'orange', badge: 'badge-orange' };
  return { label: 'Outstanding', color: 'blue', badge: 'badge-blue' };
};

/** Calculate eggs from trays */
export const traysToEggs = (trays) => (trays || 0) * 30;

/** Phone number display */
export const formatPhone = (phone) => {
  if (!phone) return '';
  return phone.replace(/^\+91/, '+91 ').replace(/(\d{5})(\d{5})$/, '$1 $2');
};
