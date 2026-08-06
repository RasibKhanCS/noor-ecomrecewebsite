import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, Save, X } from 'lucide-react';
import { apiRequest } from '../api';
import { AdminLoading, EmptyState, formatCurrency, formatDate, StatusBadge } from './utils';

const orderStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const paymentStatuses = ['pending', 'paid', 'failed', 'refunded'];
const paymentMethods = [{ value: 'cash_on_delivery', label: 'Cash on delivery' }, { value: 'bank_transfer', label: 'Bank transfer' }];

export default function OrdersView({ title, query, notify }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await apiRequest('orders');
      setOrders(payload.data);
      setError('');
      return payload.data;
    } catch (requestError) {
      setError(requestError.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => orders.filter((order) => {
    const text = `${order.order_number} ${order.customer_name} ${order.phone} ${order.payment_status} ${order.items.map((item) => item.product_name).join(' ')}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (statusFilter === 'all' || order.status === statusFilter);
  }), [orders, query, statusFilter]);

  const setSelectedField = (key, value) => setSelected((current) => ({ ...current, [key]: value }));
  const saveOrder = async () => {
    setSaving(true);
    try {
      await apiRequest('orders', { method: 'PUT', id: selected.id, body: JSON.stringify({
        status: selected.status,
        payment_method: selected.payment_method,
        payment_status: selected.payment_status,
        amount_paid: Number(selected.amount_paid || 0),
        payment_reference: selected.payment_reference || '',
      }) });
      notify('Order and payment record updated.');
      const refreshed = await load();
      setSelected(refreshed.find((order) => order.id === selected.id) || null);
    } catch (requestError) {
      notify(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <AdminLoading label="Loading orders…" />;
  if (error) return <EmptyState title="Orders could not load" copy={error} />;

  return (
    <section className="admin-view orders-view">
      <div className="admin-page-heading"><div><h1>{title}</h1></div><select className="heading-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{orderStatuses.map((status) => <option value={status} key={status}>{status}</option>)}</select></div>
      <section className="admin-panel">{visible.length ? <div className="admin-table-wrap"><table className="admin-table orders-table"><thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Product</th><th>Size</th><th>Colour</th><th>Total</th><th>Payment</th><th>Status</th><th /></tr></thead><tbody>{visible.map((order) => { const item = order.items[0] || {}; return <tr key={order.id} onClick={() => setSelected(order)} className="clickable-row"><td className="rose-text">#{order.order_number}</td><td>{formatDate(order.created_at)}</td><td><strong>{order.customer_name}</strong><small>{order.phone}</small></td><td>{item.product_name || '—'}{order.items.length > 1 ? <small>+{order.items.length - 1} more</small> : null}</td><td>{item.size || '—'}</td><td><span className="colour-cell"><i style={{ backgroundColor: item.colour_hex }} />{item.colour_name || '—'}</span></td><td>{formatCurrency(order.total)}</td><td><StatusBadge status={order.payment_status} /><small>{order.payment_method === 'bank_transfer' ? 'Bank transfer' : 'COD'}</small></td><td><StatusBadge status={order.status} /></td><td><ChevronRight /></td></tr>; })}</tbody></table></div> : <EmptyState title="No orders found" copy="New storefront checkouts will appear here." />}</section>
      {selected ? <div className="admin-drawer-overlay" role="presentation" onMouseDown={() => setSelected(null)}><aside className="admin-drawer order-drawer" role="dialog" aria-modal="true" aria-labelledby="order-title" onMouseDown={(event) => event.stopPropagation()}><div className="drawer-heading"><div><h2 id="order-title">#{selected.order_number}</h2><p>Placed {formatDate(selected.created_at)}</p></div><button onClick={() => setSelected(null)} aria-label="Close order details"><X /></button></div>
        <div className="order-detail-section"><h3>Order status</h3><select value={selected.status} onChange={(event) => setSelectedField('status', event.target.value)}>{orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></div>
        <div className="order-detail-section"><h3>Payment record</h3><div className="payment-form-grid"><label><span>Method</span><select value={selected.payment_method} onChange={(event) => setSelectedField('payment_method', event.target.value)}>{paymentMethods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}</select></label><label><span>Status</span><select value={selected.payment_status} onChange={(event) => setSelectedField('payment_status', event.target.value)}>{paymentStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label><label><span>Amount received</span><input type="number" min="0" max={selected.total} value={selected.amount_paid} onChange={(event) => setSelectedField('amount_paid', event.target.value)} /></label><label><span>Reference</span><input value={selected.payment_reference || ''} onChange={(event) => setSelectedField('payment_reference', event.target.value)} placeholder="Optional transaction ID" /></label></div></div>
        <div className="order-detail-section"><h3>Customer</h3><dl><div><dt>Name</dt><dd>{selected.customer_name}</dd></div><div><dt>Phone</dt><dd>{selected.phone}</dd></div><div><dt>Email</dt><dd>{selected.email || '—'}</dd></div><div><dt>Delivery</dt><dd>{[selected.address, selected.city].filter(Boolean).join(', ') || '—'}</dd></div></dl></div>
        <div className="order-detail-section"><h3>Items & profit</h3>{selected.items.map((item) => <article className="order-detail-item" key={item.id}><div><strong>{item.product_name}</strong><small>{item.size} · {item.colour_name} · Qty {item.quantity}</small><small>Cost {formatCurrency(item.unit_cost)} · Profit {formatCurrency(item.profit)}</small></div><span>{formatCurrency(item.line_total)}</span></article>)}</div>
        <div className="order-totals"><p><span>Subtotal</span><strong>{formatCurrency(selected.subtotal)}</strong></p><p><span>Shipping</span><strong>{formatCurrency(selected.shipping)}</strong></p><p><span>Gross profit</span><strong className="profit-value">{formatCurrency(selected.gross_profit)}</strong></p><p><span>Total</span><strong>{formatCurrency(selected.total)}</strong></p><button className="admin-primary save-order-button" onClick={saveOrder} disabled={saving}><Save /> {saving ? 'Saving…' : 'Save order & payment'}</button></div>
      </aside></div> : null}
    </section>
  );
}
