import { useEffect, useState } from 'react';
import { ImageUp, Plus, Trash2, X } from 'lucide-react';

const adultSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const kidsSizes = ['2Y', '4Y', '6Y', '8Y', '10Y', '12Y'];
const defaultColours = [
  { name: 'Olive', value: '#4b4c2c' },
  { name: 'Black', value: '#171713' },
  { name: 'Rose', value: '#a45f5e' },
];

const blankForm = {
  name: '', category_id: '', subcategory: '', price: '', cost_price: '', stock_qty: '', description: '', image_url: '/images/abaya-olive.png', status: 'active', sizes: ['S', 'M', 'L'], colours: defaultColours,
};

export default function ProductFormDrawer({ product, categories, onClose, onSave, onAddCategory, onUpload }) {
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (product?.id) {
      setForm({
        name: product.name,
        category_id: String(product.category_id),
        subcategory: product.subcategory || '',
        price: String(product.price),
        cost_price: String(product.cost_price || 0),
        stock_qty: String(product.stock_qty),
        description: product.description || '',
        image_url: product.image_url || product.image || '',
        status: product.status || 'active',
        sizes: product.sizes || [],
        colours: product.colours?.length ? product.colours : defaultColours,
      });
    } else {
      setForm({ ...blankForm, category_id: categories[0]?.id ? String(categories[0].id) : '' });
    }
  }, [product, categories]);

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const selectedCategory = categories.find((category) => String(category.id) === String(form.category_id));
  const availableSizes = selectedCategory?.name === 'Kids Modest Wear' ? kidsSizes : adultSizes;
  const changeCategory = (categoryId) => {
    const category = categories.find((item) => String(item.id) === categoryId);
    setForm((current) => ({ ...current, category_id: categoryId, sizes: category?.name === 'Kids Modest Wear' ? ['4Y', '6Y', '8Y'] : ['S', 'M', 'L'] }));
  };
  const toggleSize = (size) => setForm((current) => ({
    ...current,
    sizes: current.sizes.includes(size) ? current.sizes.filter((item) => item !== size) : [...current.sizes, size],
  }));
  const updateColour = (index, key, value) => setForm((current) => ({ ...current, colours: current.colours.map((colour, colourIndex) => colourIndex === index ? { ...colour, [key]: value } : colour) }));
  const removeColour = (index) => setForm((current) => ({ ...current, colours: current.colours.filter((_, colourIndex) => colourIndex !== index) }));

  const chooseImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const result = await onUpload(file);
      setField('image_url', result.url);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.name.trim() || !form.category_id || Number(form.price) < 0 || Number(form.cost_price) < 0) {
      setError('Please add a product name, category, valid price and cost.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ ...form, category_id: Number(form.category_id), price: Number(form.price), cost_price: Number(form.cost_price || 0), stock_qty: Number(form.stock_qty || 0) });
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-drawer-overlay" role="presentation" onMouseDown={onClose}>
      <aside className="admin-drawer product-drawer" role="dialog" aria-modal="true" aria-labelledby="product-form-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="drawer-heading"><div><h2 id="product-form-title">{product?.id ? 'Edit product' : 'Add product'}</h2><p>{product?.id ? 'Update product details and options.' : 'Create a new product for your store.'}</p></div><button onClick={onClose} aria-label="Close product form"><X /></button></div>
        <form id="product-form" onSubmit={submit}>
          <label className="admin-field full"><span>Product name *</span><input value={form.name} onChange={(event) => setField('name', event.target.value)} placeholder="Enter product name" /></label>
          <label className="admin-field full"><span>Category *</span><select value={form.category_id} onChange={(event) => changeCategory(event.target.value)}><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><button type="button" className="inline-action" onClick={onAddCategory}>No category? Add a new category</button></label>
          <label className="admin-field"><span>Price (PKR) *</span><input type="number" min="0" value={form.price} onChange={(event) => setField('price', event.target.value)} placeholder="e.g. 18500" /></label>
          <label className="admin-field"><span>Cost price (PKR) *</span><input type="number" min="0" value={form.cost_price} onChange={(event) => setField('cost_price', event.target.value)} placeholder="e.g. 10000" /></label>
          <label className="admin-field"><span>Stock quantity *</span><input type="number" min="0" value={form.stock_qty} onChange={(event) => setField('stock_qty', event.target.value)} placeholder="e.g. 50" /></label>
          <label className="admin-field"><span>Subcategory</span><input value={form.subcategory} onChange={(event) => setField('subcategory', event.target.value)} placeholder="e.g. Embroidered" /></label>
          <label className="admin-field"><span>Status</span><select value={form.status} onChange={(event) => setField('status', event.target.value)}><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select></label>
          <label className="admin-field full"><span>Description</span><textarea rows="4" value={form.description} onChange={(event) => setField('description', event.target.value)} placeholder="Describe the fabric, fit and details…" /></label>
          <div className="admin-field full"><span>Product image</span><div className="admin-image-picker">{form.image_url ? <img src={form.image_url} alt="Product preview" /> : <ImageUp />}<div><label className="admin-secondary image-file-button"><ImageUp /> {uploading ? 'Uploading…' : 'Choose file'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} disabled={uploading} /></label><small>JPG, PNG or WebP · maximum 5 MB</small></div></div><input value={form.image_url} onChange={(event) => setField('image_url', event.target.value)} placeholder="Or paste an image URL" /></div>

          <fieldset className="admin-fieldset"><legend>Sizes</legend><div className="admin-size-options">{availableSizes.map((size) => <button type="button" key={size} className={form.sizes.includes(size) ? 'selected' : ''} onClick={() => toggleSize(size)}>{size}</button>)}</div></fieldset>
          <fieldset className="admin-fieldset colours-fieldset"><legend>Colours</legend>
            <div className="admin-colour-list">{form.colours.map((colour, index) => <div className="admin-colour-row" key={`${index}-${colour.name}`}><input value={colour.name} onChange={(event) => updateColour(index, 'name', event.target.value)} aria-label={`Colour ${index + 1} name`} /><input type="color" value={colour.value} onChange={(event) => updateColour(index, 'value', event.target.value)} aria-label={`Colour ${index + 1} value`} /><button type="button" onClick={() => removeColour(index)} aria-label={`Remove ${colour.name || 'colour'}`}><Trash2 /></button></div>)}</div>
            <button type="button" className="admin-secondary small" onClick={() => setField('colours', [...form.colours, { name: '', value: '#9a8877' }])}><Plus /> Add colour</button>
          </fieldset>
          {error ? <p className="admin-form-error">{error}</p> : null}
        </form>
        <div className="product-drawer-actions"><button type="button" className="admin-secondary" onClick={onClose}>Cancel</button><button type="submit" form="product-form" className="admin-primary" disabled={saving}>{saving ? 'Saving…' : 'Save product'}</button></div>
      </aside>
    </div>
  );
}
