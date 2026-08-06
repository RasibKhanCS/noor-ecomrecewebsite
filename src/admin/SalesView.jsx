import { useEffect, useMemo, useState } from 'react';
import { Banknote, Boxes, CircleDollarSign, TrendingUp, WalletCards } from 'lucide-react';
import { apiRequest } from '../api';
import { AdminLoading, EmptyState, formatCurrency, formatDate, StatusBadge } from './utils';

const cards = [
  { key: 'revenue', label: 'Sales revenue', icon: TrendingUp, currency: true },
  { key: 'cost_of_goods', label: 'Product cost', icon: WalletCards, currency: true },
  { key: 'gross_profit', label: 'Gross profit', icon: CircleDollarSign, currency: true },
  { key: 'items_sold', label: 'Items sold', icon: Boxes },
  { key: 'paid_amount', label: 'Payments received', icon: Banknote, currency: true },
];

const paymentLabel = (method) => method === 'bank_transfer' ? 'Bank transfer' : 'Cash on delivery';

export default function SalesView({ title, query }) {
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('sales').then((result) => active && setPayload(result)).catch((requestError) => active && setError(requestError.message));
    return () => { active = false; };
  }, []);

  const rows = useMemo(() => (payload?.data || []).filter((sale) => `${sale.order_number} ${sale.customer_name} ${sale.phone} ${sale.product_name} ${sale.size} ${sale.colour_name}`.toLowerCase().includes(query.toLowerCase())), [payload, query]);

  if (error) return <EmptyState title="Sales could not load" copy={error} />;
  if (!payload) return <AdminLoading label="Calculating sales and profit…" />;

  return (
    <section className="admin-view sales-view">
      <div className="admin-page-heading"><div><h1>{title}</h1><p>Every sold item, customer, payment and gross profit in one place.</p></div></div>
      <div className="summary-band sales-summary">{cards.map(({ key, label, icon: Icon, currency }) => <article key={key}><span className="summary-icon"><Icon /></span><div><small>{label}</small><strong>{currency ? formatCurrency(payload.summary[key]) : Number(payload.summary[key]).toLocaleString('en-PK')}</strong><em>{key === 'gross_profit' ? `${payload.summary.margin_percent}% margin` : 'Live store total'}</em></div></article>)}</div>
      <section className="admin-panel">
        {rows.length ? <div className="admin-table-wrap"><table className="admin-table sales-table"><thead><tr><th>Order / date</th><th>Customer</th><th>Product bought</th><th>Size / colour</th><th>Qty</th><th>Sale</th><th>Cost</th><th>Profit</th><th>Payment</th></tr></thead><tbody>{rows.map((sale) => <tr key={sale.id}><td><strong className="rose-text">#{sale.order_number}</strong><small>{formatDate(sale.created_at)}</small></td><td><strong>{sale.customer_name}</strong><small>{sale.phone}</small></td><td>{sale.product_name}</td><td>{sale.size || '—'} / {sale.colour_name || '—'}</td><td>{sale.quantity}</td><td>{formatCurrency(sale.line_total)}</td><td>{formatCurrency(sale.unit_cost * sale.quantity)}</td><td className="profit-value">{formatCurrency(sale.profit)}</td><td><StatusBadge status={sale.payment_status} /><small>{paymentLabel(sale.payment_method)}</small></td></tr>)}</tbody></table></div> : <EmptyState title="No sold items found" copy="Completed storefront orders will appear here." />}
      </section>
    </section>
  );
}
