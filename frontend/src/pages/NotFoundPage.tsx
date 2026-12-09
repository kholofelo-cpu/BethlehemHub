
import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <section className="page-header">
      <p className="eyebrow">404 ERROR</p>
      <h1>Page Not Found</h1>
      <p>Sorry, the page you are looking for does not exist.</p>
      <Link to="/" className="primary-button">
        Return Home
      </Link>
    </section>
  );
};

export default NotFoundPage;
