import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Boxes, CircleDollarSign, Plus, ShoppingBag, TrendingUp, UsersRound } from 'lucide-react';
import { apiRequest } from '../api';
import { AdminLoading, EmptyState, formatCurrency, StatusBadge } from './utils';

const summaryConfig = [
  { key: 'revenue', label: 'Revenue', icon: TrendingUp, currency: true },
  { key: 'gross_profit', label: 'Gross profit', icon: CircleDollarSign, currency: true },
  { key: 'orders', label: 'Orders', icon: ShoppingBag },
  { key: 'customers', label: 'Customers', icon: UsersRound },
  { key: 'products', label: 'Products', icon: Boxes },
];

function SalesChart({ sales }) {
  const chart = useMemo(() => {
    const pointsByDate = new Map(sales.map((point) => [point.sale_date, Number(point.total)]));
    const days = Array.from({ length: 30 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (29 - index));
      const key = date.toISOString().slice(0, 10);
      return { date, total: pointsByDate.get(key) || 0 };
    });
    const max = Math.max(...days.map((day) => day.total), 1);
    const points = days.map((day, index) => `${(index / 29) * 100},${92 - (day.total / max) * 78}`).join(' ');
    return { days, points, max };
  }, [sales]);

  return (
    <div className="sales-chart" aria-label="Sales over the last 30 days">
      <div className="chart-axis"><span>{formatCurrency(chart.max)}</span><span>{formatCurrency(chart.max / 2)}</span><span>PKR 0</span></div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Sales line chart">
        <defs><linearGradient id="salesArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a6c49" stopOpacity=".22" /><stop offset="1" stopColor="#6a6c49" stopOpacity="0" /></linearGradient></defs>
        <line x1="0" y1="14" x2="100" y2="14" /><line x1="0" y1="53" x2="100" y2="53" /><line x1="0" y1="92" x2="100" y2="92" />
        <polygon points={`0,92 ${chart.points} 100,92`} fill="url(#salesArea)" />
        <polyline points={chart.points} />
      </svg>
      <div className="chart-dates"><span>{chart.days[0].date.toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })}</span><span>Last 30 days</span><span>Today</span></div>
    </div>
  );
}

export default function DashboardView({ title, onAddProduct, setPage }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('dashboard').then((payload) => active && setData(payload)).catch((requestError) => active && setError(requestError.message));
    return () => { active = false; };
  }, []);

  if (error) return <EmptyState title="Dashboard could not load" copy={error} />;
  if (!data) return <AdminLoading label="Preparing your business overview…" />;

  return (
    <section className="admin-view dashboard-view">
      <div className="admin-page-heading"><div><h1>{title}</h1></div><button className="admin-primary" onClick={onAddProduct}><Plus /> Add product</button></div>

      <div className="summary-band">
        {summaryConfig.map(({ key, label, icon: Icon, currency }) => (
          <article key={key}><span className="summary-icon"><Icon /></span><div><small>{label}</small><strong>{currency ? formatCurrency(data.summary[key]) : Number(data.summary[key]).toLocaleString('en-PK')}</strong><em>Live store total</em></div></article>
        ))}
      </div>

      <div className="dashboard-split">
        <section className="admin-panel chart-panel"><div className="panel-title"><h2>Sales progress</h2><span>Last 30 days</span></div><SalesChart sales={data.sales} /></section>
        <section className="admin-panel top-products"><div className="panel-title"><h2>Top products</h2><button onClick={() => setPage('products')}>View all <ArrowRight /></button></div>
          {data.top_products.length ? data.top_products.map((product) => (
            <article key={`${product.id}-${product.name}`}><img src={product.image || '/images/abaya-olive.png'} alt="" /><div><strong>{product.name}</strong><small>{product.sold} sold</small></div><span>{formatCurrency(product.revenue)}</span></article>
          )) : <EmptyState title="No sales yet" copy="Placed orders will reveal your top products." />}
        </section>
      </div>

      <section className="admin-panel recent-orders">
        <div className="panel-title"><h2>Recent orders</h2><button onClick={() => setPage('orders')}>View all orders <ArrowRight /></button></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Product</th><th>Size</th><th>Colour</th><th>Total</th><th>Status</th></tr></thead><tbody>
          {data.recent_orders.map((order) => { const item = order.items[0] || {}; return <tr key={order.id}><td className="rose-text">#{order.order_number}</td><td>{order.customer_name}</td><td>{item.product_name || '—'}{order.items.length > 1 ? <small> +{order.items.length - 1} more</small> : null}</td><td>{item.size || '—'}</td><td><span className="colour-cell"><i style={{ backgroundColor: item.colour_hex }} />{item.colour_name || '—'}</span></td><td>{formatCurrency(order.total)}</td><td><StatusBadge status={order.status} /></td></tr>; })}
        </tbody></table></div>
      </section>
    </section>
  );
}
