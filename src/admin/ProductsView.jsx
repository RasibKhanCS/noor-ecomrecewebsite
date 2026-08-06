import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit3, FolderPlus, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest, uploadImage } from '../api';
import ProductFormDrawer from './ProductFormDrawer';
import { AdminLoading, EmptyState, formatCurrency, StatusBadge } from './utils';

export default function ProductsView({ title, query, notify, setPage, createSignal }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [localQuery, setLocalQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [productPayload, categoryPayload] = await Promise.all([apiRequest('products'), apiRequest('categories')]);
      setProducts(productPayload.data);
      setCategories(categoryPayload.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (createSignal > 0) setEditing({}); }, [createSignal]);

  const visible = useMemo(() => {
    const lowered = `${query} ${localQuery}`.trim().toLowerCase();
    return products.filter((product) => {
      const matchesQuery = !lowered || `${product.name} ${product.category} ${product.subcategory}`.toLowerCase().includes(lowered);
      const matchesCategory = categoryFilter === 'all' || String(product.category_id) === categoryFilter;
      const matchesStock = stockFilter === 'all' || (stockFilter === 'low' ? product.stock_qty <= 10 : product.stock_qty > 10);
      return matchesQuery && matchesCategory && matchesStock;
    });
  }, [products, query, localQuery, categoryFilter, stockFilter]);

  const save = async (payload) => {
    const isEdit = Boolean(editing?.id);
    await apiRequest('products', { method: isEdit ? 'PUT' : 'POST', id: editing?.id, body: JSON.stringify(payload) });
    setEditing(null);
    notify(isEdit ? 'Product updated.' : 'Product added.');
    await load();
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? Existing orders will keep their saved product details.`)) return;
    try {
      await apiRequest('products', { method: 'DELETE', id: product.id });
      notify('Product deleted.');
      await load();
    } catch (requestError) {
      notify(requestError.message);
    }
  };

  if (loading) return <AdminLoading label="Loading products…" />;
  if (error) return <EmptyState title="Products could not load" copy={error} />;

  return (
    <section className="admin-view products-view">
      <div className="admin-page-heading"><div><h1>{title}</h1></div><div className="heading-actions"><button className="admin-secondary" onClick={() => setPage('categories')}><FolderPlus /> Add category</button><button className="admin-primary" onClick={() => setEditing({})}><Plus /> Add product</button></div></div>
      <div className="admin-tools"><label><Search /><input value={localQuery} onChange={(event) => setLocalQuery(event.target.value)} placeholder="Search products…" /></label><div><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">All categories</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select><select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}><option value="all">All stock</option><option value="in">In stock</option><option value="low">Low stock</option></select></div></div>
      <section className="admin-panel product-table-panel">
        {visible.length ? <div className="admin-table-wrap"><table className="admin-table product-admin-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Cost / margin</th><th>Stock</th><th>Sizes</th><th>Colours</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {visible.map((product) => <tr key={product.id}><td><span className="product-table-name"><img src={product.image || '/images/abaya-olive.png'} alt="" /><span><strong>{product.name}</strong><small>{product.subcategory || 'No subcategory'}</small></span></span></td><td>{product.category}</td><td>{formatCurrency(product.price)}</td><td><strong>{formatCurrency(product.cost_price)}</strong><small className="profit-value">+{formatCurrency(Number(product.price) - Number(product.cost_price))}</small></td><td><strong className={product.stock_qty <= 10 ? 'low-stock' : ''}>{product.stock_qty}</strong></td><td><span className="compact-list">{product.sizes.join(', ') || '—'}</span></td><td><span className="colour-dots">{product.colours.slice(0, 5).map((colour) => <i key={colour.name} title={colour.name} style={{ backgroundColor: colour.value }} />)}</span></td><td><StatusBadge status={product.status} /></td><td><span className="row-actions"><button onClick={() => setEditing(product)} aria-label={`Edit ${product.name}`}><Edit3 /></button><button className="danger" onClick={() => remove(product)} aria-label={`Delete ${product.name}`}><Trash2 /></button></span></td></tr>)}
        </tbody></table></div> : <EmptyState title="No products found" copy="Try another search or add a new product." />}
      </section>
      {editing ? <ProductFormDrawer product={editing} categories={categories} onClose={() => setEditing(null)} onSave={save} onUpload={uploadImage} onAddCategory={() => { setEditing(null); setPage('categories'); }} /> : null}
    </section>
  );
}
