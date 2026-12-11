
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardRoutes: Record<string, string> = {
    'Food Owner': '/food-owner',
    'Salon Owner': '/salon-owner',
    Driver: '/driver',
    Stylist: '/stylist',
    Admin: '/admin',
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
    } finally {
      navigate('/', { replace: true });
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-top-row">
        <Link to="/" className="logo" aria-label="BethlehemHub home">
          Bethlehem<span>Hub</span>
        </Link>

        <div className="nav-actions">
          {!loading && user && (
            <>
              <span className="nav-user">
                {user.name}{' '}
                <span className="nav-user-role">({user.role})</span>
              </span>

              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          )}

          {!loading && !user && (
            <>
              <Link to="/login" className="login-link">
                Login
              </Link>

              <Link to="/register" className="register-button">
                Join Us
              </Link>
            </>
          )}
        </div>
      </div>

      <nav className="navbar-links" aria-label="Main navigation">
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
          <>
            <NavLink to="/orders">My Orders</NavLink>
            <NavLink to="/bookings">My Bookings</NavLink>
          </>
        )}

        {!loading && canManageShops && (
          <NavLink to="/shop-management">
            Shop Management
          </NavLink>
        )}

        {!loading && dashboardRoute && (
          <NavLink to={dashboardRoute}>Dashboard</NavLink>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
