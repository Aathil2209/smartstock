import { useState } from 'react';
import Logo from '../components/Logo.jsx';
import API from '../api.js';
import { useAuth } from '../context/auth.jsx';

export default function AuthPage({ theme, onToggleTheme }) {
  const { authenticate } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await fetch(`${API}/api/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Something went wrong.');
      authenticate(data);
    } catch (err) {
      setError(err.message || 'Unable to connect to SmartStock server.');
    } finally { setBusy(false); }
  }

  return (
    <div className="auth-screen">
      <section className="auth-brand-panel">
        <div className="auth-brand"><Logo size={42} /><span>SmartStock</span></div>
        <div className="auth-brand-copy">
          <span className="auth-eyebrow">INVENTORY, MADE SIMPLE</span>
          <h1>Know your stock.<br /><span>Grow your business.</span></h1>
          <p>A clearer view of your products, sales and day-to-day business performance.</p>
        </div>
        <div className="auth-brand-foot"><span className="auth-dot" /> Your business, in sync.</div>
      </section>

      <section className="auth-form-panel">
        <button type="button" className="btn btn--secondary auth-theme-toggle" onClick={onToggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
          <span aria-hidden="true">{theme === "dark" ? "☀" : "◐"}</span> {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><Logo size={36} /><strong>SmartStock</strong></div>
          <div className="auth-heading">
            <span className="auth-eyebrow">WELCOME {mode === 'login' ? 'BACK' : 'ABOARD'}</span>
            <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
            <p>{mode === 'login' ? 'Enter your details to access your workspace.' : 'Set up your SmartStock workspace in a moment.'}</p>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && <label>Full name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" minLength={2} maxLength={60} required /></label>}
            <label>Email address<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required /></label>
            <label>Password
              <span className="auth-password-wrap"><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'} minLength={mode === 'register' ? 8 : undefined} maxLength={72} required /><button type="button" onClick={() => setShowPassword((v) => !v)}>{showPassword ? 'Hide' : 'Show'}</button></span>
            </label>
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span aria-hidden="true">→</span></button>
          </form>
          <p className="auth-switch">{mode === 'login' ? "Don't have an account?" : 'Already have an account?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}> {mode === 'login' ? 'Create account' : 'Sign in'}</button></p>
          <p className="auth-security">Protected workspace · Your account data stays private</p>
        </div>
      </section>
    </div>
  );
}
