import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './Loaders';

const ProtectedRoute = ({ role }) => {
  const { initializing, isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <PageLoader message="Verifying your session…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (role && user.role !== role) {
    return (
      <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />
    );
  }

  return <Outlet />;
};

export default ProtectedRoute;
