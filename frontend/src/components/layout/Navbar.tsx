
import { Link, NavLink } from 'react-router-dom';

const Navbar = () => {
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
        <Link to="/login" className="login-link">
          Login
        </Link>

        <Link to="/register" className="register-button">
          Join Us
        </Link>
      </div>
    </header>
  );
};

export default Navbar;
