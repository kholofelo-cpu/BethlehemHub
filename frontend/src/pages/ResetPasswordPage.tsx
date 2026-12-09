
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';

type ResetPasswordResponse = {
  success: boolean;
  message: string;
};

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSuccessful, setResetSuccessful] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage('');
    setError('');

    if (!token) {
      setError('This password reset link is missing its token.');
      return;
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = (await api.post('/api/auth/reset-password', {
        token,
        password,
      })) as ResetPasswordResponse;

      setMessage(
        response.message || 'Your password has been reset successfully.'
      );
      setResetSuccessful(true);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reset your password. Please try again.'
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
          {resetSuccessful ? '✓' : '🔒'}
        </div>

        <h1>
          {resetSuccessful ? 'Password Updated!' : 'Reset your password'}
        </h1>

        <p className="password-description">
          {resetSuccessful
            ? 'Your BethlehemHub password has been changed successfully. You can now sign in using your new password.'
            : 'Choose a strong new password for your BethlehemHub account. Your new password must contain at least 8 characters.'}
        </p>

        {!resetSuccessful && (
          <form onSubmit={handleSubmit} className="password-form">
            <label htmlFor="password">New password</label>

            <div className="password-input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                minLength={8}
                required
                autoComplete="new-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <label htmlFor="confirmPassword">Confirm new password</label>

            <div className="password-input-wrapper">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter your new password again"
                required
                autoComplete="new-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword((previous) => !previous)
                }
                aria-label={
                  showConfirmPassword ? 'Hide password' : 'Show password'
                }
              >
                {showConfirmPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <p className="password-hint">
              Your password must be at least 8 characters long.
            </p>

            {error && (
              <div role="alert" className="password-message password-error">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading || !token}>
              {loading ? 'Resetting...' : 'Reset password'}
            </button>
          </form>
        )}

        {message && (
          <div role="status" className="password-message password-success">
            {message}
          </div>
        )}

        {!token && !resetSuccessful && (
          <div role="alert" className="password-message password-error">
            This reset link is missing its token. Please request a new password
            reset link.
          </div>
        )}

        {resetSuccessful ? (
          <Link to="/login" className="password-primary-link">
            Go to login
          </Link>
        ) : (
          <p className="password-back-link">
            Remembered your password? <Link to="/login">Back to login</Link>
          </p>
        )}
      </section>
    </main>
  );
}
