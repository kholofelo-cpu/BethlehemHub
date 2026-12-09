
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import PageHeader from '../components/layout/common/PageHeader';
import api from '../services/api';

interface RegistrationResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

const RegisterPage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    notification_preference: 'Email',
    role: 'Customer',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setLoading(true);
    setError('');

    try {
      await api.post<RegistrationResponse>(
        '/api/auth/register',
        formData
      );

      navigate('/login', {
        replace: true,
        state: {
          registrationSuccess:
            'Account created successfully. Please log in.',
        },
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <PageHeader
        title="Join BethlehemHub"
        description="Create an account and become part of our community."
      />

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="name">Full Name</label>
        <input
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          autoComplete="name"
          required
        />

        <label htmlFor="email">Email Address</label>
        <input
          id="email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          autoComplete="email"
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          minLength={8}
          value={formData.password}
          onChange={handleChange}
          autoComplete="new-password"
          required
        />

        <label htmlFor="phone">Phone Number</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          value={formData.phone}
          onChange={handleChange}
          autoComplete="tel"
          required
        />

        <label htmlFor="address">Address</label>
        <input
          id="address"
          name="address"
          value={formData.address}
          onChange={handleChange}
          autoComplete="street-address"
          required
        />

        <label htmlFor="notification_preference">
          Notification Preference
        </label>
        <select
          id="notification_preference"
          name="notification_preference"
          value={formData.notification_preference}
          onChange={handleChange}
        >
          <option value="Phone">Phone</option>
          <option value="Email">Email</option>
          <option value="Both">Both</option>
        </select>

        <label htmlFor="role">Account Type</label>
        <select
          id="role"
          name="role"
          value={formData.role}
          onChange={handleChange}
        >
          <option value="Customer">Customer</option>
          <option value="Food Owner">Food Owner</option>
          <option value="Salon Owner">Salon Owner</option>
          <option value="Driver">Driver</option>
          <option value="Stylist">Stylist</option>
        </select>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>

        <p>
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </form>
    </div>
  );
};

export default RegisterPage;
