
import { useEffect, useState, type FormEvent } from 'react';

import PageHeader from '../components/layout/common/PageHeader';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface ProfileResponse {
  success: boolean;
  message?: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    phone: string | null;
    address: string | null;
    notification_preference: string;
    created_at: string;
  };
}

const ProfilePage = () => {
  const { refreshUser } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '',
    phone: '',
    address: '',
    notification_preference: 'Email',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response =
          await api.get<ProfileResponse>('/api/profile');

        if (active) {
          setFormData({
            name: response.user.name || '',
            email: response.user.email || '',
            role: response.user.role || '',
            phone: response.user.phone || '',
            address: response.user.address || '',
            notification_preference:
              response.user.notification_preference || 'Email',
          });
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load your profile.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await api.put<ProfileResponse>('/api/profile', {
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        notification_preference: formData.notification_preference,
      });

      await refreshUser();

      setSuccess('Your profile has been updated successfully.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update your profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="auth-page profile-page">
        <p className="profile-loading">Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="auth-page profile-page">
      <PageHeader
        title="My Profile"
        description="View and manage your personal information and notification preferences."
      />

      <form className="profile-form" onSubmit={handleSubmit}>
        <div className="profile-section-heading">
          <h2>Personal Information</h2>
          <p>Update the details associated with your account.</p>
        </div>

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
          type="email"
          value={formData.email}
          disabled
          readOnly
        />
        <small>Email address cannot be changed here.</small>

        <label htmlFor="role">Account Type</label>
        <input
          id="role"
          value={formData.role}
          disabled
          readOnly
        />

        <label htmlFor="phone">Phone Number</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          value={formData.phone}
          onChange={handleChange}
          autoComplete="tel"
          placeholder="Enter your phone number"
        />

        <label htmlFor="address">Address</label>
        <input
          id="address"
          name="address"
          value={formData.address}
          onChange={handleChange}
          autoComplete="street-address"
          placeholder="Enter your address"
        />

        <div className="profile-section-heading">
          <h2>Notification Preferences</h2>
          <p>Choose how you would like to receive notifications.</p>
        </div>

        <label htmlFor="notification_preference">
          Preferred Notification Method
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

        {error && <p className="form-error">{error}</p>}
        {success && <p className="form-success">{success}</p>}

        <button type="submit" disabled={saving}>
          {saving ? 'Saving Changes...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

export default ProfilePage;
