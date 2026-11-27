import { Link } from 'react-router-dom';

export default function AuthLayout({ title, description, children, footer }) {
  return (
    <main className="auth-shell">
      <section className="brand-panel" aria-label="CloudVault">
        <Link className="brand" to="/login"><span className="brand-mark">C</span>CloudVault</Link>
        <div className="brand-copy">
          <p className="eyebrow">SECURE BY DESIGN</p>
          <h1>Your files deserve a safer home.</h1>
          <p>Sign in securely and keep control of what matters.</p>
        </div>
        <div className="security-note"><span aria-hidden="true">✦</span> Encrypted access. Thoughtful protection.</div>
      </section>
      <section className="form-panel">
        <div className="auth-card">
          <div className="form-intro"><h2>{title}</h2><p>{description}</p></div>
          {children}
          {footer && <div className="form-footer">{footer}</div>}
        </div>
      </section>
    </main>
  );
}

