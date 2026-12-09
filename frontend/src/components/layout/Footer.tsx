
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="site-footer">
      <Link to="/" className="logo">
        Bethlehem<span>Hub</span>
      </Link>

      <p>Connecting our community, one opportunity at a time.</p>

      <div className="footer-links">
        <Link to="/">Home</Link>
        <Link to="/businesses">Businesses</Link>
        <Link to="/events">Events</Link>
        <Link to="/jobs">Jobs</Link>
        <Link to="/properties">Properties</Link>
        <Link to="/news">News</Link>
      </div>

      <p className="copyright">
        &copy; {new Date().getFullYear()} BethlehemHub. All rights reserved.
      </p>
    </footer>
  );
};

export default Footer;
