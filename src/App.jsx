import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Check, Search, X } from 'lucide-react';
import Header from './components/Header';
import ProductCard from './components/ProductCard';
import ProductQuickView from './components/ProductQuickView';
import CartDrawer from './components/CartDrawer';
import Footer from './components/Footer';
import { apiRequest, getStorefrontData } from './api';
import { categories as fallbackCategories, colours, products as fallbackProducts } from './data/products';

function App() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeSubcategory, setActiveSubcategory] = useState('All');
  const [quickProduct, setQuickProduct] = useState(null);
  const [selection, setSelection] = useState({ size: 'M', colour: colours[0], quantity: 1 });
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartCheckoutOpen, setCartCheckoutOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [storeCategories, setStoreCategories] = useState(fallbackCategories);
  const [storeProducts, setStoreProducts] = useState(fallbackProducts);

  useEffect(() => {
    let active = true;
    getStorefrontData().then(([categoryPayload, productPayload]) => {
      if (!active) return;
      setStoreCategories(categoryPayload.data);
      setStoreProducts(productPayload.data);
    }).catch(() => {
      // Keep the bundled catalogue available while the local backend restarts.
    });
    return () => { active = false; };
  }, []);

  const currentCategory = storeCategories.find((item) => item.name === activeCategory);
  const subcategories = currentCategory?.subcategories ?? [];
  const visibleProducts = useMemo(() => storeProducts.filter((product) => {
    const categoryMatch = activeCategory === 'All' || product.category === activeCategory;
    const subMatch = activeSubcategory === 'All' || activeSubcategory.startsWith('All ') || product.subcategory === activeSubcategory;
    const queryMatch = product.name.toLowerCase().includes(query.toLowerCase());
    return categoryMatch && subMatch && queryMatch;
  }), [activeCategory, activeSubcategory, query, storeProducts]);

  const chooseCategory = (category) => {
    setActiveCategory(category);
    setActiveSubcategory('All');
    document.querySelector('#shop')?.scrollIntoView({ behavior: 'smooth' });
  };

  const openProduct = (product) => {
    setQuickProduct(product);
    setSelection({ size: product.sizes.includes('M') ? 'M' : (product.sizes[0] || ''), colour: product.colours[0] || colours[0], quantity: 1 });
  };

  const addToCart = () => {
    const key = `${quickProduct.id}-${selection.size}-${selection.colour.name}`;
    setCart((items) => {
      const existing = items.find((item) => item.key === key);
      if (existing) return items.map((item) => item.key === key ? { ...item, quantity: item.quantity + selection.quantity } : item);
      return [...items, { ...quickProduct, ...selection, key }];
    });
    setQuickProduct(null);
    setCartCheckoutOpen(true);
    setCartOpen(true);
    setToast(`${quickProduct.name} added to your bag.`);
    setTimeout(() => setToast(''), 2600);
  };

  const checkout = async (customer, paymentMethod) => {
    const result = await apiRequest('orders', {
      method: 'POST',
      body: JSON.stringify({
        customer,
        payment_method: paymentMethod,
        items: cart.map((item) => ({ product_id: item.id, size: item.size, colour: item.colour, quantity: item.quantity })),
      }),
    });
    setCart([]);
    setToast(`Order ${result.order_number} placed successfully.`);
    window.setTimeout(() => setToast(''), 3200);
    return result;
  };

  return (
    <div id="top">
      <Header cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)} menuOpen={menuOpen} setMenuOpen={setMenuOpen} onBagOpen={() => { setCartCheckoutOpen(false); setCartOpen(true); }} onSearch={() => setSearchOpen(true)} />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <h1>Modesty,<br />beautifully<br />redefined.</h1>
            <p>Thoughtfully made silhouettes for every chapter of your day.</p>
            <div className="hero-actions">
              <button className="primary" onClick={() => document.querySelector('#shop')?.scrollIntoView({ behavior: 'smooth' })}>Shop the collection</button>
              <button className="secondary" onClick={() => document.querySelector('#story')?.scrollIntoView({ behavior: 'smooth' })}>Discover our story</button>
            </div>
          </div>
          <div className="hero-media"><img src="/images/abaya-olive.png" alt="Woman wearing NURÉ olive embroidered abaya" /><span>01 — The Olive Edit</span></div>
          <a className="scroll-cue" href="#collections" aria-label="Scroll to collections"><ArrowDown /></a>
        </section>

        <section className="collections" id="collections">
          <div className="section-intro"><h2>Designed for<br />every moment</h2><p>Five worlds of modest dressing,<br />made to move with you.</p></div>
          <div className="category-rail">
            {storeCategories.map((category, index) => (
              <button className={index === 0 ? 'category-tile category-featured' : 'category-tile'} key={category.name} onClick={() => chooseCategory(category.name)}>
                <span className="category-image"><img src={category.image} alt="" /></span>
                <span className="category-label"><strong>{category.name}</strong><ArrowRight /></span>
              </button>
            ))}
          </div>
        </section>

        <section className="new-edit" id="new">
          <div className="new-heading"><div><h2>The new edit</h2><p>Quiet statements, beautifully considered.</p></div><button onClick={() => chooseCategory('All')}>View all pieces <ArrowRight /></button></div>
          <div className="featured-products">
            {storeProducts.filter((_, index) => [0, 4, 8, 12].includes(index)).map((product) => <ProductCard key={product.id} product={product} onOpen={openProduct} />)}
          </div>
        </section>

        <section className="shop" id="shop">
          <div className="shop-heading"><h2>The collection</h2><p>Explore every silhouette, shade and detail.</p></div>
          <div className="category-tabs" role="tablist" aria-label="Product categories">
            {['All', ...storeCategories.map((item) => item.name)].map((category) => (
              <button key={category} className={activeCategory === category ? 'active' : ''} onClick={() => { setActiveCategory(category); setActiveSubcategory('All'); }}>{category}</button>
            ))}
          </div>
          {subcategories.length > 0 ? (
            <div className="subcategory-tabs">
              {subcategories.map((subcategory) => <button key={subcategory} className={activeSubcategory === subcategory || (activeSubcategory === 'All' && subcategory.startsWith('All ')) ? 'active' : ''} onClick={() => setActiveSubcategory(subcategory)}>{subcategory}</button>)}
            </div>
          ) : null}
          <div className="shop-tools"><span>{visibleProducts.length} pieces</span><button onClick={() => setSearchOpen(true)}><Search /> Find a piece</button></div>
          <div className="product-grid">
            {visibleProducts.map((product) => <ProductCard key={product.id} product={product} onOpen={openProduct} />)}
          </div>
        </section>

        <section className="story" id="story">
          <div className="story-media"><img src="/images/story.png" alt="Mother and daughter walking together in NURÉ modest clothing" /></div>
          <div className="story-copy"><h2>Made with intention.</h2><p>Considered fabrics, graceful coverage and thoughtful details — designed for comfort, confidence and everyday beauty.</p><button className="text-link">Read our story <ArrowRight /></button></div>
        </section>
      </main>
      <Footer />

      <ProductQuickView product={quickProduct} selection={selection} setSelection={setSelection} onClose={() => setQuickProduct(null)} onAdd={addToCart} />
      <CartDrawer open={cartOpen} checkoutOpen={cartCheckoutOpen} setCheckoutOpen={setCartCheckoutOpen} cart={cart} onClose={() => { setCartOpen(false); setCartCheckoutOpen(false); }} setCart={setCart} onCheckout={checkout} />
      {searchOpen ? (
        <div className="search-overlay">
          <div className="search-box"><Search /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search abayas, hijabs, dresses…" /><button aria-label="Close search" onClick={() => setSearchOpen(false)}><X /></button></div>
          <div className="search-results">
            <span>{query ? `${visibleProducts.length} results` : 'Start typing to discover'}</span>
            {query ? visibleProducts.slice(0, 4).map((product) => <button key={product.id} onClick={() => { setSearchOpen(false); openProduct(product); }}><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>{product.category}</small></span><ArrowRight /></button>) : null}
          </div>
        </div>
      ) : null}
      {toast ? <div className="toast"><Check /> {toast}</div> : null}
    </div>
  );
}

export default App;
