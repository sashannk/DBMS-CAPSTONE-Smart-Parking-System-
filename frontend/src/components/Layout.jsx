import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function SiteLayout() {
  const { isAuthenticated, user, signOut } = useAuth();
  const navigate = useNavigate();
  const leave = () => { signOut(); navigate('/'); };
  return <div className="app-shell">
    <header className="topbar">
      <Link to="/" className="brand"><span className="brand-mark">P</span><span>smart<span className="brand-light">park</span></span></Link>
      <nav className="main-nav" aria-label="Main navigation">
        <NavLink to="/zones">Explore</NavLink>
        {isAuthenticated && <><NavLink to="/dashboard">Dashboard</NavLink><NavLink to="/reservations">My bookings</NavLink></>}
      </nav>
      <div className="nav-actions">
        {isAuthenticated ? <><Link className="user-chip" to="/account"><span className="avatar">{user?.full_name?.[0] || 'U'}</span><span>{user?.full_name?.split(' ')[0] || 'Account'}</span></Link><button className="button button-quiet button-small" onClick={leave}>Sign out</button></>
          : <><Link className="button button-quiet button-small" to="/login">Log in</Link><Link className="button button-primary button-small" to="/register">Create account</Link></>}
      </div>
    </header>
    <main><Outlet /></main>
    <footer className="footer"><span>SmartPark · Smart Parking Management</span><span>University DBMS Capstone · MySQL powered</span></footer>
  </div>;
}

export function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <div className="auth-required"><div className="eyebrow">Your parking, in one place</div><h1>Sign in to continue</h1><p>Log in or create an account to manage vehicles and reservations.</p><Link className="button button-primary" to="/login">Go to login</Link></div>;
  return children;
}

export function PageHeading({ eyebrow, title, text, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{text && <p>{text}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>;
}

export function Loading({ label = 'Loading your parking data…' }) { return <div className="loading"><span className="spinner" />{label}</div>; }
export function ErrorNotice({ children }) { return children ? <div className="notice notice-error" role="alert">{children}</div> : null; }
export function EmptyState({ title, text, action }) { return <div className="empty-state"><span className="empty-icon">⌕</span><h3>{title}</h3><p>{text}</p>{action}</div>; }
