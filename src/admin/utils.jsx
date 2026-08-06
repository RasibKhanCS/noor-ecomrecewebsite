export const formatCurrency = (value) => `PKR ${Number(value || 0).toLocaleString('en-PK')}`;

export const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
  : '—';

export function StatusBadge({ status }) {
  return <span className={`admin-status status-${status}`}>{status}</span>;
}

export function AdminLoading({ label = 'Loading data…' }) {
  return <div className="admin-loading"><span />{label}</div>;
}

export function EmptyState({ title, copy }) {
  return <div className="admin-empty"><h3>{title}</h3><p>{copy}</p></div>;
}
