import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { MiniCart } from './MiniCart';
import { AuthModal } from './AuthModal';

export function Navbar() {
  const { user, logout, refresh } = useAuth();
  const { cart } = useCart();
  const [open, setOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const heroMode = location.pathname === '/' && !scrolled;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isAdmin = user?.role === 'admin';

  const handleAuthClose = () => {
    setAuthModalOpen(false);
    refresh();
  };

  return (
    <nav className={`sticky top-0 z-40 border-b transition-colors duration-300 ${heroMode ? 'border-transparent' : 'border-brand-border glass-panel'}`}>
      <div className={`flex items-center justify-between px-4 transition-all duration-300 md:px-6 lg:px-8 ${heroMode ? 'py-4' : 'py-2'}`}>
        <Link
          to="/"
          className="flex items-center gap-2"
          onClick={() => setOpen(false)}
        >
          <img src="/images/logo.png" alt="GranX" className={`w-auto transition-all duration-300 ${heroMode ? 'h-9' : 'h-7'}`} />
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `px-3 py-2 rounded-lg transition-colors ${isActive ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'text-brand-muted hover:text-brand-text'}`}
          >
            Home
          </NavLink>
          <NavLink
            to="/catalog"
            className={({ isActive }) => `px-3 py-2 rounded-lg transition-colors ${isActive ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'text-brand-muted hover:text-brand-text'}`}
          >
            Catalog
          </NavLink>
          <NavLink
            to="/support"
            className={({ isActive }) => `px-3 py-2 rounded-lg transition-colors ${isActive ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'text-brand-muted hover:text-brand-text'}`}
          >
            Support
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `px-3 py-2 rounded-lg transition-colors ${isActive ? 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20' : 'text-brand-muted hover:text-brand-text'}`}
            >
              Admin
            </NavLink>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <button
              onClick={() => navigate('/account')}
              className="relative p-2 rounded-lg text-brand-muted hover:text-brand-text hover:bg-white/5 transition-colors"
              aria-label="Account"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </button>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="relative p-2 rounded-lg text-brand-muted hover:text-brand-text hover:bg-white/5 transition-colors"
              aria-label="Sign in"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </button>
          )}
          <button
            onClick={() => setDrawerOpen(true)}
            className={`relative p-2 rounded-lg text-brand-muted hover:text-brand-text hover:bg-white/5 transition-colors ${cart?.itemCount ? '' : 'opacity-60'}`}
            aria-label="Shopping cart"
          >
            <span className="inline-block w-5 h-5 rounded-full border border-current border-[1.2px] flex items-center justify-center text-[10px] font-bold">
              {cart?.itemCount ?? 0}
            </span>
          </button>
          <button
            onClick={() => setOpen(true)}
            className="md:hidden p-2 rounded-lg text-brand-text hover:bg-white/5 transition-colors"
            aria-label="Menu"
          >
            ☰
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-brand-panel border-l border-brand-border shadow-panel transform translate-x-full transition-transform duration-300" />
        </div>
      )}
      <MiniCart open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <AuthModal open={authModalOpen} onClose={handleAuthClose} />
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-brand-border bg-brand-black/40 mt-auto">
      <div className="px-4 py-10 md:px-8 lg:px-10">
        <div className="flex flex-col lg:flex-row gap-8 justify-between items-start md:items-center">
          <div className="flex items-center gap-2">
            <img src="/images/logo.png" alt="GranX" className="h-7 w-auto" />
          </div>
          <p className="text-sm text-brand-muted max-w-sm">
            Premium smartphones with authentic warranty, secure shopping, and reliable support.
          </p>
        </div>

        <div className="mt-8 lg:mt-0 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm text-brand-muted">
          <div>
            <h4 className="text-brand-text font-semibold mb-4">Shop</h4>
            <ul className="space-y-2">
              <li><Link to="/catalog" className="hover:text-brand-accent">Catalog</Link></li>
              <li><Link to="/support" className="hover:text-brand-accent">Support & FAQ</Link></li>
              <li><Link to="/account" className="hover:text-brand-accent">My Account</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-brand-text font-semibold mb-4">Policies</h4>
            <ul className="space-y-2">
              <li><a href="#" className="hover:text-brand-accent">Terms of Service</a></li>
              <li><a href="#" className="hover:text-brand-accent">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-brand-accent">Return & Refund</a></li>
              <li><a href="#" className="hover:text-brand-accent">Warranty</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-brand-text font-semibold mb-4">For Business</h4>
            <ul className="space-y-2">
              <li><a href="#" className="hover:text-brand-accent">Bulk Orders</a></li>
              <li><a href="#" className="hover:text-brand-accent">Partners</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-brand-text font-semibold mb-4">Administration</h4>
            <ul className="space-y-2">
              <li><Link to="/admin/login" className="hover:text-brand-accent">Admin Login</Link></li>
              <li><Link to="/admin" className="hover:text-brand-accent">Admin Dashboard</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-brand-border/50 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-brand-muted">
          <span>GranX. Premium smartphone retailer.</span>
          <span>All prices shown are final; manual payment methods verified before fulfillment.</span>
        </div>
      </div>
    </footer>
  );
}
