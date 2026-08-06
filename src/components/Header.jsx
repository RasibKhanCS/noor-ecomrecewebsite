import { Menu, Search, ShoppingBag, X } from 'lucide-react';

export default function Header({ cartCount, menuOpen, setMenuOpen, onBagOpen, onSearch }) {
  const goTo = (id) => {
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  };

  return (
    <header className="site-header">
      <button className="brand" onClick={() => goTo('#top')} aria-label="NURÉ home">NURÉ</button>
      <nav className={menuOpen ? 'nav nav-open' : 'nav'} aria-label="Main navigation">
        <button onClick={() => goTo('#new')}>New In</button>
        <button onClick={() => goTo('#shop')}>Shop</button>
        <button onClick={() => goTo('#collections')}>Collections</button>
        <button onClick={() => goTo('#story')}>Our Story</button>
      </nav>
      <div className="header-actions">
        <button aria-label="Search products" onClick={onSearch}><Search /></button>
        <button className="bag-button" aria-label={`Shopping bag with ${cartCount} items`} onClick={onBagOpen}>
          <ShoppingBag />
          {cartCount > 0 ? <span>{cartCount}</span> : null}
        </button>
        <button className="menu-button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
