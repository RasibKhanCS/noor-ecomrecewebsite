import { useEffect, useState } from 'react';
import { Menu, Search } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import DashboardView from './DashboardView';
import ProductsView from './ProductsView';
import CategoriesView from './CategoriesView';
import OrdersView from './OrdersView';
import CustomersView from './CustomersView';
import SalesView from './SalesView';
import LoginView from './LoginView';
import { apiRequest } from '../api';
import './admin.css';

const pageTitles = {
  dashboard: 'Business overview',
  orders: 'Orders',
  products: 'Products',
  categories: 'Categories',
  customers: 'Customers',
  sales: 'Sales & profit',
};

export default function AdminApp() {
  const [page, setPage] = useState('dashboard');
  const [query, setQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [createProductSignal, setCreateProductSignal] = useState(0);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    apiRequest('auth')
      .then((result) => setUser(result.user))
      .catch(() => setUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2600);
  };

  const addProduct = () => {
    setPage('products');
    setCreateProductSignal((value) => value + 1);
  };

  const logout = async () => {
    await apiRequest('auth', { method: 'POST', query: { action: 'logout' } }).catch(() => {});
    setUser(null);
  };

  if (authLoading) return <div className="admin-auth-loading"><span />Checking secure session…</div>;
  if (!user) return <LoginView onLogin={setUser} />;

  return (
    <div className="admin-app">
      <AdminSidebar page={page} setPage={(next) => { setPage(next); setQuery(''); }} open={sidebarOpen} onClose={() => setSidebarOpen(false)} user={user} onLogout={logout} />
      {sidebarOpen ? <button className="admin-sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" /> : null}
      <div className="admin-shell">
        <header className="admin-topbar">
          <button className="admin-menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu /></button>
          <label className="admin-global-search"><Search /><span className="sr-only">Search current page</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search orders, products, customers…" /></label>
          <a className="admin-store-link" href="/">Storefront</a>
        </header>
        <main className="admin-main">
          {page === 'dashboard' ? <DashboardView title={pageTitles[page]} onAddProduct={addProduct} setPage={setPage} /> : null}
          {page === 'products' ? <ProductsView title={pageTitles[page]} query={query} notify={notify} setPage={setPage} createSignal={createProductSignal} /> : null}
          {page === 'categories' ? <CategoriesView title={pageTitles[page]} query={query} notify={notify} /> : null}
          {page === 'orders' ? <OrdersView title={pageTitles[page]} query={query} notify={notify} /> : null}
          {page === 'customers' ? <CustomersView title={pageTitles[page]} query={query} /> : null}
          {page === 'sales' ? <SalesView title={pageTitles[page]} query={query} /> : null}
        </main>
      </div>
      {toast ? <div className="admin-toast">{toast}</div> : null}
    </div>
  );
}
