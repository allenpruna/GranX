import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center" />;
  if (!user) {
    const { pathname, search } = useLocation();
    return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  }
  return <>{children}</>;
}

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center" />;
  if (!user) {
    const { pathname } = useLocation();
    return <Navigate to={`/admin/login?next=${encodeURIComponent(pathname)}`} replace />;
  }
  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <h2 className="text-2xl font-bold text-brand-text mb-2">Administrator access required</h2>
        <p className="text-brand-muted mb-6">Sign in with an administrator account to continue.</p>
        <button className="btn-primary" onClick={() => { window.location.href = '/admin/login'; }}>
          Admin login
        </button>
      </div>
    );
  }
  return <>{children}</>;
}
