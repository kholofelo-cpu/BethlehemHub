import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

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
  is_active: boolean;
}

interface MenuItem {
  item_id: string;
  name: string;
  description: string | null;
  price: number | string;
  image_url: string | null;
  is_available: boolean;
}

interface Service {
  service_id: string;
  name: string;
  category: string;
  price: number | string;
  duration_minutes: number;
  is_available: boolean;
}

interface ShopDetailsResponse {
  success: boolean;
  shop: Shop;
  menu_items: MenuItem[];
  services: Service[];
}

const getShopCategoryLabel = (shopType: Shop['shop_type']): string => {
  return shopType === 'FOOD' ? 'Food' : 'Hair Salon + Nails';
};

const formatPrice = (price: number | string): string => {
  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return 'Price unavailable';
  }

  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
  }).format(amount);
};

const ShopDetailsPage = () => {
  const { shop_id } = useParams<{ shop_id: string }>();

  const [shop, setShop] = useState<Shop | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchShopDetails = async () => {
      if (!shop_id) {
        if (active) {
          setError('Shop information could not be identified.');
          setLoading(false);
        }
        return;
      }

      try {
        const response = await api.get<ShopDetailsResponse>(
          `/api/shops/${shop_id}`
        );

        if (active) {
          setShop(response.shop);
          setMenuItems(response.menu_items || []);
          setServices(response.services || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load shop details.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchShopDetails();

    return () => {
      active = false;
    };
  }, [shop_id]);

  return (
    <main className="auth-page shop-details-page">
      <PageHeader
        title={shop?.shop_name || 'Shop Details'}
        description="View shop information, menu items and available services."
      />

      <div className="shop-details-back">
        <Link to="/shops">Back to Shops</Link>
      </div>

      {loading && <p>Loading shop details...</p>}

      {!loading && error && (
        <section className="shop-details-message">
          <h2>Shop Unavailable</h2>
          <p>
            This shop could not be found or is currently inactive.
            Please return to the shops directory to explore other shops.
          </p>
          <Link to="/shops">Browse Shops</Link>
        </section>
      )}

      {!loading && !error && shop && (
        <>
          <section className="shop-details-card">
            <div className="shop-card-heading">
              <div>
                <h2>{shop.shop_name}</h2>
                <span className="shop-type">
                  {getShopCategoryLabel(shop.shop_type)}
                </span>
              </div>
            </div>

            <div className="shop-details-information">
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
            </div>
          </section>

          {shop.shop_type === 'FOOD' && (
            <section className="shop-catalogue-section">
              <h2>Menu</h2>

              {menuItems.length === 0 ? (
                <p>No menu items have been added yet.</p>
              ) : (
                <div className="shop-catalogue-grid">
                  {menuItems.map((item) => (
                    <article
                      className="shop-catalogue-card"
                      key={item.item_id}
                    >
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="shop-menu-image"
                        />
                      )}

                      <div className="shop-catalogue-content">
                        <h3>{item.name}</h3>

                        {item.description && <p>{item.description}</p>}

                        <p className="shop-item-price">
                          {formatPrice(item.price)}
                        </p>

                        <span
                          className={
                            item.is_available
                              ? 'shop-availability available'
                              : 'shop-availability unavailable'
                          }
                        >
                          {item.is_available
                            ? 'Available'
                            : 'Currently unavailable'}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {shop.shop_type === 'SALON' && (
            <section className="shop-catalogue-section">
              <h2>Services</h2>

              {services.length === 0 ? (
                <p>No services have been added yet.</p>
              ) : (
                <div className="shop-catalogue-grid">
                  {services.map((service) => (
                    <article
                      className="shop-catalogue-card"
                      key={service.service_id}
                    >
                      <div className="shop-catalogue-content">
                        <h3>{service.name}</h3>

                        <p>
                          <strong>Category:</strong> {service.category}
                        </p>

                        <p>
                          <strong>Duration:</strong>{' '}
                          {service.duration_minutes} minutes
                        </p>

                        <p className="shop-item-price">
                          {formatPrice(service.price)}
                        </p>

                        <span
                          className={
                            service.is_available
                              ? 'shop-availability available'
                              : 'shop-availability unavailable'
                          }
                        >
                          {service.is_available
                            ? 'Available'
                            : 'Currently unavailable'}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
};

export default ShopDetailsPage;