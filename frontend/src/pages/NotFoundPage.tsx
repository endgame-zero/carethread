import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { roleHome } from '../components/ProtectedRoute';
import { Brand } from '../components/ui/Brand';

export function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? roleHome(user.role) : '/login';
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-app-wash px-6 text-center">
      <Brand />
      <p className="mt-4 font-display text-6xl font-extrabold tracking-tight text-primary-600">
        404
      </p>
      <h1 className="font-display text-xl font-bold text-ink-900">Page not found</h1>
      <p className="max-w-sm text-sm leading-relaxed text-ink-500">
        That URL doesn’t match anything here — or you don’t have permission to see it.
      </p>
      <Link to={home} className="btn-primary mt-2">
        Take me home
      </Link>
    </div>
  );
}
