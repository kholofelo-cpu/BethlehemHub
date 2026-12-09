
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import PageHeader from '../components/layout/common/PageHeader';
import { useAuth } from '../context/AuthContext';

interface LocationState {
  registrationSuccess?: string;
}

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as LocationState | null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);

      const destinations: Record<string, string> = {
        Admin: '/admin',
        'Food Owner': '/food-owner',
        'Salon Owner': '/salon-owner',
        Driver: '/driver',
        Stylist: '/stylist',
        Customer: '/',
      };

      navigate(destinations[user.role] || '/', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Login failed. Please check your details and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <PageHeader
        title="Welcome Back"
        description="Login to your BethlehemHub account."
      />

      <form className="auth-form" onSubmit={handleSubmit}>
        {state?.registrationSuccess && (
          <p className="form-success" role="status">
            {state.registrationSuccess}
          </p>
        )}

        <label htmlFor="email">Email Address</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />

        <p className="text-right">
          <Link to="/forgot-password">Forgot password?</Link>
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'Signing In...' : 'Login'}
        </button>

        <p>
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </form>
    </div>
  );
};

export default LoginPage;
