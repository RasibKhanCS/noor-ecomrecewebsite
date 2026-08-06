import { BarChart3, Boxes, LayoutGrid, LogOut, PanelLeftClose, ShoppingBag, Store, TrendingUp, UsersRound, X } from 'lucide-react';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'sales', label: 'Sales & profit', icon: TrendingUp },
  { id: 'products', label: 'Products', icon: Boxes },
  { id: 'categories', label: 'Categories', icon: LayoutGrid },
  { id: 'customers', label: 'Customers', icon: UsersRound },
];

export default function AdminSidebar({ page, setPage, open, onClose, user, onLogout }) {
  return (
    <aside className={`admin-sidebar ${open ? 'is-open' : ''}`}>
      <div className="admin-brand-row">
        <a className="admin-brand" href="/">NURÉ</a>
        <button className="admin-sidebar-close" onClick={onClose} aria-label="Close navigation"><X /></button>
      </div>
      <nav aria-label="Admin navigation">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} className={page === id ? 'active' : ''} onClick={() => { setPage(id); onClose(); }}>
            <Icon /> <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="admin-sidebar-footer">
        <a href="/"><Store /> <span>View storefront</span></a>
        <div className="admin-owner"><span>{(user?.display_name || 'NA').split(' ').map((word) => word[0]).join('').slice(0, 2)}</span><div><strong>{user?.display_name || 'NURÉ Admin'}</strong><small>Store owner</small></div></div>
        <button className="admin-collapse" onClick={onLogout}><LogOut /> <span>Sign out</span></button>
        <button className="admin-collapse" onClick={onClose}><PanelLeftClose /> <span>Collapse</span></button>
      </div>
    </aside>
  );
}
