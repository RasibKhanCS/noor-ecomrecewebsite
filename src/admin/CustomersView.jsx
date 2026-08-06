import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { apiRequest } from '../api';
import { AdminLoading, EmptyState, formatCurrency, formatDate } from './utils';

export default function CustomersView({ title, query }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest('customers').then((payload) => active && setCustomers(payload.data)).catch((requestError) => active && setError(requestError.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const visible = useMemo(() => customers.filter((customer) => `${customer.full_name} ${customer.phone} ${customer.email} ${customer.city}`.toLowerCase().includes(query.toLowerCase())), [customers, query]);
  if (loading) return <AdminLoading label="Loading customers…" />;
  if (error) return <EmptyState title="Customers could not load" copy={error} />;

  return (
    <section className="admin-view customers-view">
      <div className="admin-page-heading"><div><h1>{title}</h1></div></div>
      <section className="admin-panel">{visible.length ? <div className="admin-table-wrap"><table className="admin-table customers-table"><thead><tr><th>Customer</th><th>Phone</th><th>Location</th><th>Orders</th><th>Total spent</th><th>Last order</th><th /></tr></thead><tbody>{visible.map((customer) => <tr key={customer.id} className="clickable-row" onClick={() => setSelected(customer)}><td><strong>{customer.full_name}</strong><small>{customer.email || 'No email'}</small></td><td>{customer.phone}</td><td>{customer.city || '—'}</td><td>{customer.total_orders}</td><td>{formatCurrency(customer.total_spent)}</td><td>{formatDate(customer.last_order)}</td><td><ChevronRight /></td></tr>)}</tbody></table></div> : <EmptyState title="No customers found" copy="Customer profiles are created automatically at checkout." />}</section>
      {selected ? <div className="admin-drawer-overlay" role="presentation" onMouseDown={() => setSelected(null)}><aside className="admin-drawer customer-drawer" role="dialog" aria-modal="true" aria-labelledby="customer-title" onMouseDown={(event) => event.stopPropagation()}><div className="drawer-heading"><div><h2 id="customer-title">{selected.full_name}</h2><p>Customer since {formatDate(selected.created_at)}</p></div><button onClick={() => setSelected(null)} aria-label="Close customer details"><X /></button></div><div className="customer-value"><span>{selected.total_orders}<small>Orders</small></span><span>{formatCurrency(selected.total_spent)}<small>Total spent</small></span></div><div className="order-detail-section"><h3>Contact details</h3><dl><div><dt>Phone</dt><dd>{selected.phone}</dd></div><div><dt>Email</dt><dd>{selected.email || '—'}</dd></div><div><dt>Address</dt><dd>{selected.address || '—'}</dd></div><div><dt>City</dt><dd>{selected.city || '—'}</dd></div><div><dt>Last order</dt><dd>{formatDate(selected.last_order)}</dd></div></dl></div></aside></div> : null}
    </section>
  );
}
