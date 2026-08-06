import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { formatPrice } from '../data/products';

export default function ProductQuickView({ product, selection, setSelection, onClose, onAdd }) {
  if (!product) return null;
  const update = (key, value) => setSelection((current) => ({ ...current, [key]: value }));

  return (
    <div className="overlay" role="presentation" onMouseDown={onClose}>
      <section className="quick-panel" role="dialog" aria-modal="true" aria-labelledby="quick-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="panel-close" onClick={onClose} aria-label="Close quick view"><X /></button>
        <div className="quick-media">
          <img className={product.imageClass} src={product.image} alt={product.name} />
        </div>
        <div className="quick-content">
          <p className="category-line">{product.category} / {product.subcategory}</p>
          <h2 id="quick-title">{product.name}</h2>
          <p className="quick-price">{formatPrice(product.price)}</p>
          <p className="quick-description">{product.description}</p>

          <fieldset>
            <legend>Choose size <a href="#size-guide" onClick={(event) => event.preventDefault()}>Size guide</a></legend>
            <div className="size-options">
              {product.sizes.map((size) => (
                <button key={size} className={selection.size === size ? 'selected' : ''} onClick={() => update('size', size)}>{size}</button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Choose colour <span>{selection.colour.name}</span></legend>
            <div className="colour-options">
              {product.colours.map((colour) => (
                <button key={colour.name} className={selection.colour.name === colour.name ? 'selected' : ''} onClick={() => update('colour', colour)} title={colour.name} aria-label={colour.name}>
                  <span style={{ backgroundColor: colour.value }} />
                </button>
              ))}
            </div>
          </fieldset>

          <div className="purchase-row">
            <div className="quantity" aria-label="Quantity selector">
              <button aria-label="Decrease quantity" onClick={() => update('quantity', Math.max(1, selection.quantity - 1))}><Minus /></button>
              <span>{selection.quantity}</span>
              <button aria-label="Increase quantity" onClick={() => update('quantity', selection.quantity + 1)}><Plus /></button>
            </div>
            <button className="primary add-button" onClick={onAdd}><ShoppingBag /> Add to bag</button>
          </div>
          <p className="delivery-note">Complimentary delivery across Pakistan on orders over Rs. 10,000.</p>
        </div>
      </section>
    </div>
  );
}
