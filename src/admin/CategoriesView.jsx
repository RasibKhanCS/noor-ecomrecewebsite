import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api';
import { AdminLoading, EmptyState } from './utils';

const blankCategory = { name: '', description: '', image_url: '/images/abaya-olive.png' };

export default function CategoriesView({ title, query, notify }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankCategory);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await apiRequest('categories');
      setCategories(payload.data);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const visible = useMemo(() => categories.filter((category) => `${category.name} ${category.description}`.toLowerCase().includes(query.toLowerCase())), [categories, query]);

  const openForm = (category = {}) => {
    setEditing(category);
    setForm(category.id ? { name: category.name, description: category.description, image_url: category.image_url } : blankCategory);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await apiRequest('categories', { method: editing?.id ? 'PUT' : 'POST', id: editing?.id, body: JSON.stringify(form) });
      notify(editing?.id ? 'Category updated.' : 'Category added.');
      setEditing(null);
      await load();
    } catch (saveError) {
      notify(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (category) => {
    if (!window.confirm(`Delete “${category.name}”?`)) return;
    try {
      await apiRequest('categories', { method: 'DELETE', id: category.id });
      notify('Category deleted.');
      await load();
    } catch (requestError) {
      notify(requestError.message);
    }
  };

  if (loading) return <AdminLoading label="Loading categories…" />;
  if (error) return <EmptyState title="Categories could not load" copy={error} />;

  return (
    <section className="admin-view categories-view">
      <div className="admin-page-heading"><div><h1>{title}</h1></div><button className="admin-primary" onClick={() => openForm()}><Plus /> Add category</button></div>
      <section className="admin-panel">
        {visible.length ? <div className="admin-table-wrap"><table className="admin-table category-table"><thead><tr><th>Category</th><th>Description</th><th>Subcategories</th><th>Products</th><th>Actions</th></tr></thead><tbody>{visible.map((category) => <tr key={category.id}><td><span className="product-table-name"><img src={category.image || '/images/abaya-olive.png'} alt="" /><strong>{category.name}</strong></span></td><td><span className="category-description">{category.description || '—'}</span></td><td>{category.subcategories.slice(1).join(', ') || '—'}</td><td>{category.product_count}</td><td><span className="row-actions"><button onClick={() => openForm(category)} aria-label={`Edit ${category.name}`}><Edit3 /></button><button className="danger" onClick={() => remove(category)} aria-label={`Delete ${category.name}`}><Trash2 /></button></span></td></tr>)}</tbody></table></div> : <EmptyState title="No categories found" copy="Add your first category to organise products." />}
      </section>
      {editing ? <div className="admin-drawer-overlay" role="presentation" onMouseDown={() => setEditing(null)}><aside className="admin-drawer category-drawer" role="dialog" aria-modal="true" aria-labelledby="category-title" onMouseDown={(event) => event.stopPropagation()}><div className="drawer-heading"><div><h2 id="category-title">{editing.id ? 'Edit category' : 'Add category'}</h2><p>Use a short, familiar name customers understand.</p></div><button onClick={() => setEditing(null)} aria-label="Close category form"><X /></button></div><form onSubmit={save}><label className="admin-field full"><span>Category name *</span><input autoFocus value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Abayas" /></label><label className="admin-field full"><span>Description</span><textarea rows="4" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="A short category description" /></label><label className="admin-field full"><span>Category image URL</span><input value={form.image_url} onChange={(event) => setForm((current) => ({ ...current, image_url: event.target.value }))} placeholder="/images/category.png" /></label><div className="drawer-actions"><button type="button" className="admin-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="admin-primary" disabled={saving}>{saving ? 'Saving…' : 'Save category'}</button></div></form></aside></div> : null}
    </section>
  );
}
