import { useEffect, useState, type FormEvent } from 'react';

import PageHeader from '../components/layout/common/PageHeader';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface Shop {
  shop_id: string;
  owner_id: string;
  shop_name: string;
  shop_type: 'FOOD' | 'SALON';
  location: string;
  address: string;
  phone: string | null;
  opening_hours: string | null;
  is_active: boolean;
  owner_name?: string;
  owner_email?: string;
}

interface ShopsResponse {
  success: boolean;
  shops: Shop[];
}

interface ShopResponse {
  success: boolean;
  message: string;
  shop: Shop;
}

const emptyForm = {
  shop_name: '',
  location: 'Bethlehem',
  address: '',
  phone: '',
  opening_hours: '',
};

const getShopCategoryLabel = (shopType: Shop['shop_type']): string => {
  return shopType === 'FOOD' ? 'Food' : 'Hair Salon + Nails';
};

const ShopManagementPage = () => {
  const { user } = useAuth();

  const isAdmin = user?.role === 'Admin';
  const shopType =
    user?.role === 'Food Owner' ? 'FOOD' : 'SALON';

  const [shops, setShops] = useState<Shop[]>([]);
  const [formData, setFormData] = useState(emptyForm);
  const [editingShopId, setEditingShopId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const fetchShops = async () => {
      try {
        const response = await api.get<ShopsResponse>('/api/shops');

        if (active) {
          setShops(response.shops);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load shops.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchShops();

    return () => {
      active = false;
    };
  }, []);

  const loadShops = async () => {
    try {
      const response = await api.get<ShopsResponse>('/api/shops');
      setShops(response.shops);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load shops.'
      );
    }
  };

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
    setSuccess('');
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingShopId(null);
  };

  const handleEdit = (shop: Shop) => {
    setFormData({
      shop_name: shop.shop_name,
      location: shop.location || 'Bethlehem',
      address: shop.address,
      phone: shop.phone || '',
      opening_hours: shop.opening_hours || '',
    });

    setEditingShopId(shop.shop_id);
    setError('');
    setSuccess('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingShopId) {
        const response = await api.put<ShopResponse>(
          `/api/shops/${editingShopId}`,
          formData
        );

        setSuccess(response.message);
      } else {
        const response = await api.post<ShopResponse>(
          '/api/shops',
          {
            ...formData,
            shop_type: shopType,
          }
        );

        setSuccess(response.message);
      }

      resetForm();
      await loadShops();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save shop details.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (shop: Shop) => {
    setError('');
    setSuccess('');

    try {
      const response = await api.patch<ShopResponse>(
        `/api/shops/${shop.shop_id}/status`,
        { is_active: !shop.is_active }
      );

      setSuccess(response.message);
      await loadShops();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update shop status.'
      );
    }
  };

  if (loading) {
    return (
      <main className="auth-page shop-management-page">
        <p>Loading shops...</p>
      </main>
    );
  }

  return (
    <main className="auth-page shop-management-page">
      <PageHeader
        title="Shop Management"
        description={
          isAdmin
            ? 'View and manage registered Food and Hair Salon + Nails businesses.'
            : 'Register and manage your shop information.'
        }
      />

      {!isAdmin && (
        <form className="shop-form" onSubmit={handleSubmit}>
          <div className="shop-section-heading">
            <h2>
              {editingShopId ? 'Update Your Shop' : 'Register Your Shop'}
            </h2>
            <p>
              {editingShopId
                ? 'Update your shop information below.'
                : `Register your ${getShopCategoryLabel(shopType)} business on BethlehemHub.`}
            </p>
          </div>

          <label htmlFor="shop_name">Shop Name</label>
          <input
            id="shop_name"
            name="shop_name"
            value={formData.shop_name}
            onChange={handleChange}
            required
          />

          <label htmlFor="location">Town / Location</label>
          <input
            id="location"
            name="location"
            value={formData.location}
            onChange={handleChange}
            required
          />

          <label htmlFor="address">Street Address</label>
          <input
            id="address"
            name="address"
            value={formData.address}
            onChange={handleChange}
            required
          />

          <label htmlFor="phone">Contact Number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
          />

          <label htmlFor="opening_hours">Opening Hours</label>
          <input
            id="opening_hours"
            name="opening_hours"
            value={formData.opening_hours}
            onChange={handleChange}
            placeholder="e.g. Monday - Saturday, 08:00 - 17:00"
          />

          <div className="shop-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingShopId
                  ? 'Save Changes'
                  : 'Register Shop'}
            </button>

            {editingShopId && (
              <button
                type="button"
                className="shop-cancel-button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {error && <p className="form-error">{error}</p>}
      {success && <p className="form-success">{success}</p>}

      <section className="shop-list-section">
        <div className="shop-section-heading">
          <h2>{isAdmin ? 'All Registered Shops' : 'Your Shops'}</h2>
          <p>
            {shops.length} {shops.length === 1 ? 'shop' : 'shops'} found
          </p>
        </div>

        {shops.length === 0 ? (
          <p>No shops have been registered yet.</p>
        ) : (
          <div className="shop-grid">
            {shops.map((shop) => (
              <article className="shop-card" key={shop.shop_id}>
                <div className="shop-card-heading">
                  <div>
                    <h3>{shop.shop_name}</h3>
                    <span className="shop-type">
                      {getShopCategoryLabel(shop.shop_type)}
                    </span>
                  </div>

                  <span
                    className={
                      shop.is_active
                        ? 'shop-status active'
                        : 'shop-status inactive'
                    }
                  >
                    {shop.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <p><strong>Location:</strong> {shop.location}</p>
                <p><strong>Address:</strong> {shop.address}</p>
                <p><strong>Phone:</strong> {shop.phone || 'Not provided'}</p>
                <p>
                  <strong>Opening Hours:</strong>{' '}
                  {shop.opening_hours || 'Not provided'}
                </p>

                {isAdmin && (
                  <p>
                    <strong>Owner:</strong>{' '}
                    {shop.owner_name || shop.owner_email || shop.owner_id}
                  </p>
                )}

                <div className="shop-card-actions">
                  {!isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleEdit(shop)}
                    >
                      Edit Shop
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      className="shop-status-button"
                      onClick={() => void handleStatusChange(shop)}
                    >
                      {shop.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default ShopManagementPage;