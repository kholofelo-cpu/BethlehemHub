
import './App.css';
import heroImage from './assets/hero.png';

function App() {
  return (
    <div className="homepage">
      <header className="navbar">
        <a href="#home" className="logo">
          Bethlehem<span>Hub</span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#explore">Explore</a>
          <a href="#community">Community</a>
          <a href="#about">About</a>
        </nav>

        <div className="nav-actions">
          <a href="#join" className="login-link">Login</a>
          <a href="#join" className="register-button">Join Us</a>
        </div>
      </header>

      <main>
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

            <a href="#explore" className="primary-button">
              Explore BethlehemHub
            </a>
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
            </article>

            <article className="explore-card">
              <h3>Events</h3>
              <p>Find out what's happening around your community.</p>
            </article>

            <article className="explore-card">
              <h3>Jobs</h3>
              <p>Explore local employment opportunities.</p>
            </article>

            <article className="explore-card">
              <h3>Properties</h3>
              <p>Discover available properties and listings.</p>
            </article>

            <article className="explore-card">
              <h3>Community News</h3>
              <p>Stay informed about local news and updates.</p>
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
          <a href="mailto:info@bethlehemhub.co.za" className="primary-button">
            Get in Touch
          </a>
        </section>
      </main>

      <footer id="about">
        <a href="#home" className="logo">
          Bethlehem<span>Hub</span>
        </a>
        <p>Connecting our community, one opportunity at a time.</p>
        <p className="copyright">
          © {new Date().getFullYear()} BethlehemHub. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default App;
