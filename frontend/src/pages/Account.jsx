import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService.js';

export default function Account() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = sessionStorage.getItem('cloudvault_access_token');
    authService.me(token)
      .then(({ user: u }) => setUser(u))
      .catch(() => { sessionStorage.removeItem('cloudvault_access_token'); navigate('/login', { replace: true }); });
  }, [navigate]);

  function logout() { sessionStorage.removeItem('cloudvault_access_token'); navigate('/login'); }

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div className="brand"><span className="brand-mark">C</span>CloudVault</div>
        <nav className="dash-nav">
          <Link to="/dashboard" className="nav-item">📊 Dashboard</Link>
          <Link to="/files" className="nav-item">📁 My Files</Link>
          <Link to="/account" className="nav-item active">👤 Account</Link>
        </nav>
        <button className="secondary-button" style={{marginTop:'auto'}} onClick={logout}>Log out</button>
      </aside>
      <main className="dash-main">
        <header className="dash-header"><h2>Account</h2></header>
        <div className="account-info-card">
          <p className="eyebrow">AUTHENTICATED USER</p>
          <h3>{user ? user.name : 'Loading…'}</h3>
          <p>{user?.email}</p>
          <p className="auth-note">🔒 Session authenticated with CloudVault API.</p>
        </div>
      </main>
    </div>
  );
}

