import { Headphones, RotateCcw, Truck } from 'lucide-react';
import { useState } from 'react';

export default function Footer() {
  const [joined, setJoined] = useState(false);
  const submit = (event) => {
    event.preventDefault();
    setJoined(true);
    event.currentTarget.reset();
  };

  return (
    <>
      <section className="service-strip" aria-label="Our services">
        <span><Truck /> Complimentary delivery</span>
        <span><RotateCcw /> Easy 14-day returns</span>
        <span><Headphones /> Thoughtful support</span>
      </section>
      <section className="newsletter">
        <div><h2>A quieter kind of inbox.</h2><p>New collections, styling notes and stories from NURÉ.</p></div>
        {joined ? <p className="joined-message">Welcome to our world. Check your inbox soon.</p> : (
          <form onSubmit={submit}>
            <label className="sr-only" htmlFor="email">Your email address</label>
            <input id="email" type="email" required placeholder="Your email address" />
            <button type="submit">Join the list</button>
          </form>
        )}
      </section>
      <footer>
        <div className="footer-brand"><span>NURÉ</span><p>© 2026 NURÉ. Made thoughtfully.</p></div>
        <div><h3>Shop</h3><a href="#new">New In</a><a href="#shop">Abayas</a><a href="#shop">Hijabs</a><a href="#shop">Dresses</a><a href="#shop">Prayer Wear</a><a href="#shop">Kids</a></div>
        <div><h3>Help</h3><a href="#help">Delivery & Returns</a><a href="#help">Size Guide</a><a href="#help">Care Guide</a><a href="#help">Contact</a></div>
        <div><h3>Follow</h3><a href="#social">Instagram</a><a href="#social">Pinterest</a><a href="#social">TikTok</a></div>
      </footer>
    </>
  );
}
