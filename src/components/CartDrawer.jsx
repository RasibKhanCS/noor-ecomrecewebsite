import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatPrice } from '../data/products';

const blankCustomer = { full_name: '', phone: '', email: '', address: '', city: '' };

export default function CartDrawer({ open, checkoutOpen, setCheckoutOpen, cart, onClose, setCart, onCheckout }) {
  const [customer, setCustomer] = useState(blankCustomer);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');

  useEffect(() => {
    if (!open) {
      setCustomer(blankCustomer);
      setError('');
      setSuccess(null);
      setPaymentMethod('cash_on_delivery');
    }
  }, [open]);

  if (!open) return null;
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const finalTotal = total >= 10000 ? total : total + 350;
  const updateQuantity = (key, change) => setCart((items) => items
    .map((item) => item.key === key ? { ...item, quantity: Math.max(1, item.quantity + change) } : item));
  const remove = (key) => setCart((items) => items.filter((item) => item.key !== key));

  const placeOrder = async (event) => {
    event.preventDefault();
    setError('');
    if (!customer.full_name.trim() || !customer.phone.trim() || !customer.address.trim() || !customer.city.trim()) {
      setError('Please add your name, phone, address and city.');
      return;
    }
    setSaving(true);
    try {
      const result = await onCheckout(customer, paymentMethod);
      setSuccess(result);
    } catch (checkoutError) {
      setError(checkoutError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay cart-overlay" role="presentation" onMouseDown={onClose}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping bag" onMouseDown={(event) => event.stopPropagation()}>
        <header>
          <h2>{checkoutOpen ? 'Checkout' : 'Your bag'} <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span></h2>
          <button onClick={onClose} aria-label="Close bag"><X /></button>
        </header>
        {success ? (
          <div className="checkout-success"><Check /><h3>Thank you for your order.</h3><p>Your order number is <strong>{success.order_number}</strong>.</p><span>Total: {formatPrice(success.total)}</span><button className="primary" onClick={onClose}>Continue shopping</button></div>
        ) : checkoutOpen ? (
          <form className="checkout-form" onSubmit={placeOrder}>
            <button type="button" className="checkout-back" onClick={() => setCheckoutOpen(false)}><ArrowLeft /> Back to bag</button>
            <div><h3>Delivery details</h3><p>We’ll save these details with your order.</p></div>
            <label><span>Full name *</span><input autoFocus value={customer.full_name} onChange={(event) => setCustomer((current) => ({ ...current, full_name: event.target.value }))} placeholder="Your full name" /></label>
            <label><span>Phone number *</span><input value={customer.phone} onChange={(event) => setCustomer((current) => ({ ...current, phone: event.target.value }))} placeholder="03XX XXXXXXX" /></label>
            <label><span>Email</span><input type="email" value={customer.email} onChange={(event) => setCustomer((current) => ({ ...current, email: event.target.value }))} placeholder="you@example.com" /></label>
            <label><span>Delivery address *</span><textarea rows="3" value={customer.address} onChange={(event) => setCustomer((current) => ({ ...current, address: event.target.value }))} placeholder="House, street and area" /></label>
            <label><span>City *</span><input value={customer.city} onChange={(event) => setCustomer((current) => ({ ...current, city: event.target.value }))} placeholder="Karachi" /></label>
            <label><span>Payment method *</span><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="cash_on_delivery">Cash on delivery</option><option value="bank_transfer">Bank transfer</option></select></label>
            <div className="checkout-total"><span>Order total</span><strong>{formatPrice(finalTotal)}</strong></div>
            {error ? <p className="checkout-error">{error}</p> : null}
            <button className="primary" disabled={saving}>{saving ? 'Placing order…' : 'Place order'}</button>
          </form>
        ) : cart.length === 0 ? (
          <div className="empty-cart"><ShoppingBag /><h3>Your bag is waiting.</h3><p>Explore pieces made for your everyday.</p><button className="text-link" onClick={onClose}>Continue shopping</button></div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <article className="cart-item" key={item.key}>
                  <img src={item.image} alt="" />
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.colour.name} / {item.size}</small>
                    <span>{formatPrice(item.price)}</span>
                    <div className="cart-quantity">
                      <button onClick={() => updateQuantity(item.key, -1)} aria-label="Decrease"><Minus /></button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.key, 1)} aria-label="Increase"><Plus /></button>
                    </div>
                  </div>
                  <button className="remove" onClick={() => remove(item.key)} aria-label={`Remove ${item.name}`}><Trash2 /></button>
                </article>
              ))}
            </div>
            <div className="cart-summary">
              <p><span>Subtotal</span><strong>{formatPrice(total)}</strong></p>
              <small>{total >= 10000 ? 'Complimentary shipping.' : 'PKR 350 shipping will be added.'}</small>
              <button className="primary" onClick={() => setCheckoutOpen(true)}>Checkout</button>
              <button className="text-link" onClick={onClose}>Continue shopping</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
