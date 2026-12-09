
import { Link } from 'react-router-dom';
import heroImage from '../assets/hero.png';

const HomePage = () => {
  return (
    <>
      <section className="hero-section" id="home">
        <div className="hero-content">
          <p className="eyebrow">YOUR COMMUNITY, CONNECTED</p>

          <h1>
            Welcome to <span>BethlehemHub</span>
          </h1>

          <p className="hero-description">
            Discover local businesses, explore opportunities and
            stay connected with everything happening in your community.
          </p>

          <Link to="/businesses" className="primary-button">
            Explore BethlehemHub
          </Link>
        </div>

        <div className="hero-image">
          <img src={heroImage} alt="Welcome to BethlehemHub" />
        </div>
      </section>

      <section className="explore-section" id="explore">
        <p className="eyebrow">DISCOVER MORE</p>
        <h2>Explore BethlehemHub</h2>
        <p>Everything your community has to offer, in one place.</p>

        <div className="explore-grid">
          <article className="explore-card">
            <h3>Local Businesses</h3>
            <p>Discover businesses and services in your community.</p>
            <Link to="/businesses">Explore businesses →</Link>
          </article>

          <article className="explore-card">
            <h3>Events</h3>
            <p>Find out what's happening around your community.</p>
            <Link to="/events">Explore events →</Link>
          </article>

          <article className="explore-card">
            <h3>Jobs</h3>
            <p>Explore local employment opportunities.</p>
            <Link to="/jobs">Find opportunities →</Link>
          </article>

          <article className="explore-card">
            <h3>Properties</h3>
            <p>Discover available properties and listings.</p>
            <Link to="/properties">Explore properties →</Link>
          </article>

          <article className="explore-card">
            <h3>Community News</h3>
            <p>Stay informed about local news and updates.</p>
            <Link to="/news">Read news →</Link>
          </article>
        </div>
      </section>

      <section className="community-section" id="community">
        <h2>Stronger Together</h2>
        <p>
          BethlehemHub brings people, businesses and opportunities
          together to help our community grow.
        </p>
      </section>

      <section className="join-section" id="join">
        <h2>Be Part of the Community</h2>
        <p>Join BethlehemHub and stay connected.</p>
        <Link to="/register" className="primary-button">
          Join BethlehemHub
        </Link>
      </section>
    </>
  );
};

export default HomePage;
