
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';

type ForgotPasswordResponse = {
  success: boolean;
  message: string;
};

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage('');
    setError('');
    setLoading(true);

    try {
      const response = (await api.post(
       '/api/auth/forgot-password',
        { email: email.trim() }
      )) as ForgotPasswordResponse;

      setMessage(
        response.message ||
          'If an account exists with that email address, a password reset link will be sent shortly.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your request. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="password-page">
      <section className="password-card">
        <Link to="/" className="password-logo">
          Bethlehem<span>Hub</span>
        </Link>

        <div className="password-icon" aria-hidden="true">
          ✉
        </div>

        <h1>Forgot your password?</h1>

        <p className="password-description">
          No worries! Enter the email address associated with your
          BethlehemHub account. We'll send you a link to reset your password
          if an account exists.
        </p>

        <form onSubmit={handleSubmit} className="password-form">
          <label htmlFor="email">Email address</label>

          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email address"
            required
            autoComplete="email"
          />

          {message && (
            <div role="status" className="password-message password-success">
              {message}
            </div>
          )}

          {error && (
            <div role="alert" className="password-message password-error">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Sending...' : 'Send reset link'}
          </button>
        </form>

        <p className="password-back-link">
          Remembered your password? <Link to="/login">Back to login</Link>
        </p>
      </section>
    </main>
  );
}
