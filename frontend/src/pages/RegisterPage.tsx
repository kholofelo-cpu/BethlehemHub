
import { useState, type FormEvent } from 'react';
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
  token: string;
}

const RegisterPage = () => {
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
  const [success, setSuccess] = useState('');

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
    setSuccess('');

    try {
      const response = await api.post<RegistrationResponse>(
        '/api/auth/register',
        formData
      );

      localStorage.setItem('bethlehemhub_token', response.token);
      localStorage.setItem(
        'bethlehemhub_user',
        JSON.stringify(response.user)
      );

      setSuccess('Your BethlehemHub account has been created successfully!');

      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        address: '',
        notification_preference: 'Email',
        role: 'Customer',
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
          required
        />

        <label htmlFor="email">Email Address</label>
        <input
          id="email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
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
          required
        />

        <label htmlFor="phone">Phone Number</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          value={formData.phone}
          onChange={handleChange}
          required
        />

        <label htmlFor="address">Address</label>
        <input
          id="address"
          name="address"
          value={formData.address}
          onChange={handleChange}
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
        {success && <p className="form-success">{success}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
    </div>
  );
};

export default RegisterPage;
