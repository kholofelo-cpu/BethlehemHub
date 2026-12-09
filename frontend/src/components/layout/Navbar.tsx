
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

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
        <NavLink to="/businesses">Businesses</NavLink>
        <NavLink to="/events">Events</NavLink>
        <NavLink to="/jobs">Jobs</NavLink>
        <NavLink to="/properties">Properties</NavLink>
        <NavLink to="/news">News</NavLink>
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
