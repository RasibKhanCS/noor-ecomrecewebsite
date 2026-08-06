import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import { formatPrice } from '../data/products';

export default function ProductCard({ product, onOpen }) {
  return (
    <article className="product-card">
      <button className="product-image" onClick={() => onOpen(product)} aria-label={`Choose options for ${product.name}`}>
        <img className={product.imageClass} src={product.image} alt={product.name} loading="lazy" />
        <span className="quick-view">Choose options <ArrowUpRight /></span>
      </button>
      <button className="product-info" onClick={() => onOpen(product)}>
        <span>
          <strong>{product.name}</strong>
          <small>{product.subcategory}</small>
        </span>
        <span className="product-price">{formatPrice(product.price)}</span>
      </button>
      <button className="product-add-button" onClick={() => onOpen(product)}><ShoppingBag /> Add to cart</button>
    </article>
  );
}
