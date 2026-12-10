
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardRoutes: Record<string, string> = {
    Admin: '/admin',
    Customer: '/customer',
    'Food Owner': '/food-owner',
    'Salon Owner': '/salon-owner',
    Driver: '/driver',
    Stylist: '/stylist',
  };

  const dashboardRoute = user
    ? dashboardRoutes[user.role]
    : undefined;

  const canManageShops =
    user &&
    ['Admin', 'Food Owner', 'Salon Owner'].includes(user.role);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/', { replace: true });
    } catch {
      navigate('/', { replace: true });
    }
  };

  return (
    <header className="navbar">
      <Link to="/" className="logo">
        Bethlehem<span>Hub</span>
      </Link>

      <nav>
        <NavLink to="/">Home</NavLink>
        <NavLink to="/shops">Shops</NavLink>
        <NavLink to="/businesses">Businesses</NavLink>
        <NavLink to="/events">Events</NavLink>
        <NavLink to="/jobs">Jobs</NavLink>
        <NavLink to="/properties">Properties</NavLink>
        <NavLink to="/news">News</NavLink>

        {!loading && user && (
          <NavLink to="/profile">My Profile</NavLink>
        )}

        {!loading && user?.role === 'Customer' && (
          <NavLink to="/orders">My Orders</NavLink>
        )}

        {!loading && canManageShops && (
          <NavLink to="/shop-management">Shop Management</NavLink>
        )}

        {!loading && dashboardRoute && (
          <NavLink to={dashboardRoute}>Dashboard</NavLink>
        )}
      </nav>

      <div className="nav-actions">
        {!loading && (
          <>
            {user ? (
              <>
                <span className="nav-user">
                  {user.name} ({user.role})
                </span>

                <button
                  type="button"
                  className="login-link"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="login-link">
                  Login
                </Link>

                <Link to="/register" className="register-button">
                  Join Us
                </Link>
              </>
            )}
          </>
        )}
      </div>
    </header>
  );
};

export default Navbar;
