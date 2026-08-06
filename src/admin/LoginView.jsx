import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, Store } from 'lucide-react';
import { apiRequest } from '../api';

export default function LoginView({ onLogin }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await apiRequest('auth', {
        method: 'POST',
        query: { action: 'login' },
        body: JSON.stringify({ username, password }),
      });
      onLogin(result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-mark"><Store /></div>
        <p className="admin-login-kicker">NURÉ STORE</p>
        <h1>Welcome back</h1>
        <p>Sign in to manage products, orders, payments and profit.</p>
        <form onSubmit={submit}>
          <label className="admin-field"><span>Username</span><input autoFocus autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} /></label>
          <label className="admin-field"><span>Password</span><span className="password-field"><LockKeyhole /><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff /> : <Eye />}</button></span></label>
          {error ? <p className="admin-form-error">{error}</p> : null}
          <button className="admin-primary admin-login-button" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <a href="/">← Return to storefront</a>
      </section>
    </main>
  );
}
