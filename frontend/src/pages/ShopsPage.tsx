import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import PageHeader from '../components/layout/common/PageHeader';
import api from '../services/api';

interface Shop {
  shop_id: string;
  shop_name: string;
  shop_type: 'FOOD' | 'SALON';
  location: string;
  address: string;
  phone: string | null;
  opening_hours: string | null;
  rating: number | null;
}

interface ShopsResponse {
  success: boolean;
  shops: Shop[];
}

const getShopCategoryLabel = (shopType: Shop['shop_type']) =>
  shopType === 'FOOD' ? 'Food' : 'Hair Salon + Nails';

const ShopsPage = () => {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'FOOD' | 'SALON'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let active = true;

    const fetchShops = async () => {
      try {
        const response = await api.get<ShopsResponse>('/api/shops/public');

        if (active) {
          setShops(response.shops);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load shops.'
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

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredShops = shops.filter((shop) => {
    const matchesCategory =
      filter === 'ALL' || shop.shop_type === filter;

    const matchesSearch = shop.shop_name
      .toLowerCase()
      .includes(normalizedSearch);

    return matchesCategory && matchesSearch;
  });

  return (
    <main className="auth-page shops-page">
      <PageHeader
        title="Discover Local Shops"
        description="Explore food shops and hair salons and nail businesses in Bethlehem and surrounding areas."
      />

      <div className="shop-search">
        <label htmlFor="shop-search-input">Search shops</label>
        <input
          id="shop-search-input"
          type="search"
          placeholder="Search by shop name..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
      </div>

      <div className="shop-filters">
        <button
          type="button"
          className={filter === 'ALL' ? 'active' : ''}
          onClick={() => setFilter('ALL')}
        >
          All Shops
        </button>

        <button
          type="button"
          className={filter === 'FOOD' ? 'active' : ''}
          onClick={() => setFilter('FOOD')}
        >
          Food
        </button>

        <button
          type="button"
          className={filter === 'SALON' ? 'active' : ''}
          onClick={() => setFilter('SALON')}
        >
          Hair Salon + Nails
        </button>
      </div>

      {loading && <p>Loading shops...</p>}

      {!loading && error && (
        <p className="form-error">{error}</p>
      )}

      {!loading && !error && filteredShops.length === 0 && (
        <p>
          {normalizedSearch
            ? 'No shops match your search and selected category.'
            : 'No shops found in this category yet.'}
        </p>
      )}

      {!loading && !error && filteredShops.length > 0 && (
        <div className="shop-grid">
          {filteredShops.map((shop) => (
            <article className="shop-card" key={shop.shop_id}>
              <div className="shop-card-heading">
                <div>
                  <h2>{shop.shop_name}</h2>
                  <span className="shop-type">
                    {getShopCategoryLabel(shop.shop_type)}
                  </span>
                </div>
              </div>

              <p>
                <strong>Location:</strong> {shop.location}
              </p>

              <p>
                <strong>Address:</strong> {shop.address}
              </p>

              <p>
                <strong>Contact:</strong> {shop.phone || 'Not provided'}
              </p>

              <p>
                <strong>Opening Hours:</strong>{' '}
                {shop.opening_hours || 'Not provided'}
              </p>

              {shop.rating !== null && (
                <p>
                  <strong>Rating:</strong> {shop.rating}/5
                </p>
              )}

              <Link
                to={`/shops/${shop.shop_id}`}
                className="shop-details-link"
              >
                View Details
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};

export default ShopsPage;