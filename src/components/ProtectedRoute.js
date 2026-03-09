import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * ProtectedRoute
 *
 * Props:
 *   children       — the component to render when authorized
 *   allowedRoles   — optional array of role strings; omit to allow any authenticated user
 *
 * Fixes:
 *   - Waits for auth state to hydrate (isLoading) before redirecting
 *   - Role check happens server-side too (JWT); this is UI-layer convenience only
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, isLoading } = useAuth();

  // Don't redirect until localStorage has been read (prevents flicker on refresh)
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-900" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}