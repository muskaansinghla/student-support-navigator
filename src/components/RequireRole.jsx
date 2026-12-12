import { LoaderCircle } from 'lucide-react';
import { Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { HOME_PATH } from '../lib/constants.js';

/** Shows the page only to signed-in users with one of the given roles. */
export default function RequireRole({ roles, children }) {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <LoaderCircle className="size-6 animate-spin text-teal-300" />
      </div>
    );
  }
  if (!profile) return <Navigate to="/login" replace />;
  if (!roles.includes(profile.role)) return <Navigate to={HOME_PATH[profile.role]} replace />;
  return children;
}
