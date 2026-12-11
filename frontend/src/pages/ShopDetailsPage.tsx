
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SalonBookingForm from '../components/layout/SalonBookingForm';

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
  description: string | null;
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

interface CartItem {
  cart_item_id: string;
  item_id: string;
  quantity: number;
  name: string;
  description: string | null;
  price: number | string;
  image_url: string | null;
  is_available: boolean;
  line_total: number | string;
}

interface CartResponse {
  success: boolean;
  cart: {
    cart_id: string;
    customer_id: string;
    shop_id: string;
    shop_name: string;
  } | null;
  items: CartItem[];
  subtotal: number | string;
  item_count: number;
}

interface CartActionResponse {
  success: boolean;
  message: string;
}

const formatPrice = (price: number | string): string =>
  new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
  }).format(Number(price));

const ShopDetailsPage = () => {
  const { shop_id } = useParams<{ shop_id: string }>();
  const { user, loading: authLoading } = useAuth();

  const [shop, setShop] = useState<Shop | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [services, setServices] = useState<Service[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cart, setCart] = useState<CartResponse | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState('');
  const [cartMessage, setCartMessage] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const isCustomer = user?.role === 'Customer';

  const loadCart = useCallback(async () => {
    if (!shop_id || !isCustomer) {
      setCart(null);
      return;
    }

    setCartLoading(true);
    setCartError('');

    try {
      const response = await api.get<CartResponse>(
        `/api/cart/${shop_id}`
      );

      setCart(response);
    } catch (err) {
      setCartError(
        err instanceof Error
          ? err.message
          : 'Unable to load your shopping cart.'
      );
    } finally {
      setCartLoading(false);
    }
  }, [shop_id, isCustomer]);

  // Load shop details.
  useEffect(() => {
    if (!shop_id) {
      return;
    }

    let active = true;

    const fetchShop = async () => {
      setLoading(true);
      setError('');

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

    void fetchShop();

    return () => {
      active = false;
    };
  }, [shop_id]);

  // Load cart when customer authentication is ready.
  useEffect(() => {
    if (authLoading || !isCustomer || !shop_id) {
      return;
    }

    let active = true;

    const fetchCart = async () => {
      setCartLoading(true);
      setCartError('');

      try {
        const response = await api.get<CartResponse>(
          `/api/cart/${shop_id}`
        );

        if (active) {
          setCart(response);
        }
      } catch (err) {
        if (active) {
          setCartError(
            err instanceof Error
              ? err.message
              : 'Unable to load your shopping cart.'
          );
        }
      } finally {
        if (active) {
          setCartLoading(false);
        }
      }
    };

    void fetchCart();

    return () => {
      active = false;
    };
  }, [authLoading, isCustomer, shop_id]);

  // Close cart modal with Escape.
  useEffect(() => {
    if (!isCartOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCartOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isCartOpen]);

  // Add menu item to cart.
  const addToCart = async (item: MenuItem) => {
    if (!shop_id || !isCustomer || !item.is_available) {
      return;
    }

    setActionLoading(true);
    setCartError('');
    setCartMessage('');

    try {
      const response = await api.post<CartActionResponse>(
        `/api/cart/${shop_id}/items`,
        {
          item_id: item.item_id,
          quantity: 1,
        }
      );

      setCartMessage(
        response.message || 'Item added to your cart.'
      );

      await loadCart();
    } catch (err) {
      setCartError(
        err instanceof Error
          ? err.message
          : 'Unable to add this item to your cart.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Update cart item quantity.
  const updateQuantity = async (
    item: CartItem,
    quantity: number
  ) => {
    if (!shop_id || quantity < 1) {
      return;
    }

    setActionLoading(true);
    setCartError('');
    setCartMessage('');

    try {
      await api.patch<CartActionResponse>(
        `/api/cart/${shop_id}/items/${item.item_id}`,
        { quantity }
      );

      await loadCart();
    } catch (err) {
      setCartError(
        err instanceof Error
          ? err.message
          : 'Unable to update item quantity.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Remove item from cart.
  const removeFromCart = async (item: CartItem) => {
    if (!shop_id) {
      return;
    }

    setActionLoading(true);
    setCartError('');
    setCartMessage('');

    try {
      const response = await api.delete<CartActionResponse>(
        `/api/cart/${shop_id}/items/${item.item_id}`
      );

      setCartMessage(
        response.message || 'Item removed from your cart.'
      );

      await loadCart();
    } catch (err) {
      setCartError(
        err instanceof Error
          ? err.message
          : 'Unable to remove this item.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Clear shopping cart.
  const clearCart = async () => {
    if (!shop_id || !cart?.items.length) {
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to clear your shopping cart?'
    );

    if (!confirmed) {
      return;
    }

    setActionLoading(true);
    setCartError('');
    setCartMessage('');

    try {
      const response = await api.delete<CartActionResponse>(
        `/api/cart/${shop_id}/items`
      );

      setCartMessage(
        response.message || 'Your shopping cart has been cleared.'
      );

      await loadCart();
    } catch (err) {
      setCartError(
        err instanceof Error
          ? err.message
          : 'Unable to clear your shopping cart.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Loading state.
  if ((loading && Boolean(shop_id)) || authLoading) {
    return (
      <main className="page-container shop-details-page">
        <div className="shop-state-card">
          <span className="shop-state-icon" aria-hidden="true">
            ⏳
          </span>
          <h2>Loading shop details</h2>
          <p>Please wait while we get everything ready.</p>
        </div>
      </main>
    );
  }

  // Error or missing shop.
  if (!shop_id || error || !shop) {
    return (
      <main className="page-container shop-details-page">
        <div className="shop-state-card shop-state-error">
          <span className="shop-state-icon" aria-hidden="true">
            !
          </span>
          <h2>Shop unavailable</h2>
          <p role="alert">
            {error ||
              (!shop_id
                ? 'Shop could not be found.'
                : 'Shop not found.')}
          </p>
          <Link to="/shops" className="shop-back-link">
            Back to shops
          </Link>
        </div>
      </main>
    );
  }

  const isFoodShop = shop.shop_type === 'FOOD';

  return (
    <main className="page-container shop-details-page">
      {/* Page navigation */}
      <div className="shop-details-topbar">
        <Link to="/shops" className="shop-back-link">
          ← Back to shops
        </Link>

        {isCustomer && isFoodShop && (
          <button
            type="button"
            className="shop-add-button"
            onClick={() => {
              setIsCartOpen(true);
              setCartMessage('');
              void loadCart();
            }}
          >
            🛒 Cart ({cart?.item_count || 0})
          </button>
        )}
      </div>

      {/* Shop hero */}
      <section className="shop-hero">
        <div className="shop-hero-content">
          <span className="shop-section-kicker">
            {isFoodShop ? 'LOCAL FOOD BUSINESS' : 'BEAUTY AND WELLNESS'}
          </span>

          <h1>{shop.shop_name}</h1>

          <p className="shop-hero-location">
            {shop.location}
          </p>

          <div className="shop-hero-meta">
            {shop.rating !== null && (
              <span>
                <span aria-hidden="true">★</span>{' '}
                {Number(shop.rating).toFixed(1)} rating
              </span>
            )}

            <span
              className={
                shop.is_active
                  ? 'shop-status-active'
                  : 'shop-status-inactive'
              }
            >
              <span className="shop-status-dot" />
              {shop.is_active
                ? 'Currently active'
                : 'Currently unavailable'}
            </span>
          </div>
        </div>

        <div className="shop-hero-decoration" aria-hidden="true">
          {isFoodShop ? '🍽️' : '✂️'}
        </div>
      </section>

      {/* Shop information */}
      <section className="shop-information-card">
        <div className="shop-information-heading">
          <span className="shop-section-kicker">GET TO KNOW US</span>
          <h2>Shop information</h2>
        </div>

        <div className="shop-information-grid">
          {shop.address && (
            <div className="shop-information-item">
              <span className="shop-information-icon" aria-hidden="true">
                📍
              </span>
              <div>
                <span className="shop-information-label">Address</span>
                <strong>{shop.address}</strong>
              </div>
            </div>
          )}

          {shop.phone && (
            <div className="shop-information-item">
              <span className="shop-information-icon" aria-hidden="true">
                ☎
              </span>
              <div>
                <span className="shop-information-label">Phone</span>
                <strong>{shop.phone}</strong>
              </div>
            </div>
          )}

          {shop.opening_hours && (
            <div className="shop-information-item">
              <span className="shop-information-icon" aria-hidden="true">
                ◷
              </span>
              <div>
                <span className="shop-information-label">
                  Opening hours
                </span>
                <strong>{shop.opening_hours}</strong>
              </div>
            </div>
          )}

          <div className="shop-information-item">
            <span className="shop-information-icon" aria-hidden="true">
              ▣
            </span>
            <div>
              <span className="shop-information-label">Business type</span>
              <strong>{isFoodShop ? 'Food Shop' : 'Salon'}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* Food menu */}
      {isFoodShop && (
        <section className="shop-catalog-section">
          <div className="shop-section-heading">
            <div>
              <span className="shop-section-kicker">
                FRESHLY PREPARED
              </span>
              <h2>Our Menu</h2>
              <p>Discover the items available from this shop.</p>
            </div>

            <span className="shop-catalog-count">
              {menuItems.length}{' '}
              {menuItems.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {menuItems.length === 0 ? (
            <div className="shop-empty-state">
              <span aria-hidden="true">🍽️</span>
              <h3>Menu coming soon</h3>
              <p>
                There are no menu items available at the moment.
              </p>
            </div>
          ) : (
            <div className="shop-catalog-grid">
              {menuItems.map((item) => (
                <article
                  key={item.item_id}
                  className={`shop-product-card ${
                    !item.is_available ? 'shop-card-unavailable' : ''
                  }`}
                >
                  {item.image_url ? (
                    <div className="shop-product-image-wrap">
                      <img
                        className="shop-product-image"
                        src={item.image_url}
                        alt={item.name}
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="shop-product-image-placeholder">
                      <span aria-hidden="true">🍲</span>
                    </div>
                  )}

                  <div className="shop-product-content">
                    <div className="shop-product-title-row">
                      <h3>{item.name}</h3>
                      <span className="shop-product-price">
                        {formatPrice(item.price)}
                      </span>
                    </div>

                    <p className="shop-product-description">
                      {item.description || 'No description provided.'}
                    </p>

                    <div className="shop-product-footer">
                      <span
                        className={`shop-availability ${
                          item.is_available
                            ? 'is-available'
                            : 'is-unavailable'
                        }`}
                      >
                        <span className="shop-status-dot" />
                        {item.is_available
                          ? 'Available'
                          : 'Unavailable'}
                      </span>

                      {isCustomer ? (
                        <button
                          type="button"
                          className="shop-add-button"
                          onClick={() => void addToCart(item)}
                          disabled={
                            !item.is_available ||
                            !shop.is_active ||
                            actionLoading
                          }
                        >
                          {actionLoading
                            ? 'Please wait...'
                            : '+ Add to cart'}
                        </button>
                      ) : user ? (
                        <span className="shop-order-hint">
                          Customer accounts can place orders.
                        </span>
                      ) : (
                        <Link
                          to="/login"
                          className="shop-add-button shop-login-button"
                        >
                          Log in to order
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Salon services and booking */}
      {!isFoodShop && (
        <section className="shop-catalog-section">
          <div className="shop-section-heading">
            <div>
              <span className="shop-section-kicker">
                LOOK AND FEEL YOUR BEST
              </span>
              <h2>Our Services</h2>
              <p>Explore the services offered by this salon.</p>
            </div>

            <span className="shop-catalog-count">
              {services.length}{' '}
              {services.length === 1 ? 'service' : 'services'}
            </span>
          </div>

          {services.length === 0 ? (
            <div className="shop-empty-state">
              <span aria-hidden="true">✂️</span>
              <h3>Services coming soon</h3>
              <p>
                This salon has not listed any available services yet.
              </p>
            </div>
          ) : (
            <div className="shop-catalog-grid shop-services-grid">
              {services.map((service) => (
                <article
                  key={service.service_id}
                  className="shop-service-card"
                >
                  <div className="shop-service-card-top">
                    <span
                      className="shop-service-icon"
                      aria-hidden="true"
                    >
                      ✦
                    </span>
                    <span className="shop-service-category">
                      {service.category}
                    </span>
                  </div>

                  <h3>{service.name}</h3>

                  <p className="shop-service-description">
                    {service.description ||
                      'Contact the salon for more information about this service.'}
                  </p>

                  <div className="shop-service-details">
                    <div>
                      <span className="shop-service-detail-label">
                        Price
                      </span>
                      <strong>{formatPrice(service.price)}</strong>
                    </div>

                    <div>
                      <span className="shop-service-detail-label">
                        Duration
                      </span>
                      <strong>
                        {service.duration_minutes} minutes
                      </strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {isCustomer && services.length > 0 && (
            <SalonBookingForm
              shopId={shop.shop_id}
              services={services}
              shopActive={shop.is_active}
            />
          )}

          {!user && services.length > 0 && (
            <p className="shop-order-hint">
              <Link to="/login">Log in</Link> as a customer to book an
              appointment.
            </p>
          )}

          {user && !isCustomer && (
            <p className="shop-order-hint">
              Customer accounts can book salon appointments.
            </p>
          )}
        </section>
      )}

      {/* Shopping cart modal */}
      {isCustomer && isFoodShop && isCartOpen && (
        <div
          className="cart-modal-overlay"
          onClick={() => setIsCartOpen(false)}
        >
          <section
            className="cart-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="cart-modal-header">
              <div>
                <p className="cart-modal-eyebrow">BETHLEHEMHUB</p>
                <h2 id="cart-modal-title">Your Shopping Cart</h2>
                <p>{shop.shop_name}</p>
              </div>

              <button
                type="button"
                className="cart-modal-close"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close shopping cart"
              >
                ×
              </button>
            </header>

            <div className="cart-modal-content">
              {cartMessage && (
                <p
                  className="cart-message cart-message-success"
                  role="status"
                >
                  {cartMessage}
                </p>
              )}

              {cartError && (
                <p
                  className="cart-message cart-message-error"
                  role="alert"
                >
                  {cartError}
                </p>
              )}

              {cartLoading ? (
                <p className="cart-loading">Loading your cart...</p>
              ) : cart?.items.length ? (
                <>
                  <div className="cart-items">
                    {cart.items.map((item) => (
                      <article
                        className="cart-item"
                        key={item.cart_item_id}
                      >
                        {item.image_url ? (
                          <img
                            className="cart-item-image"
                            src={item.image_url}
                            alt={item.name}
                          />
                        ) : (
                          <div className="cart-item-placeholder">
                            <span>🍽️</span>
                          </div>
                        )}

                        <div className="cart-item-info">
                          <h3>{item.name}</h3>
                          <p>{formatPrice(item.price)} each</p>

                          {!item.is_available && (
                            <span className="cart-unavailable">
                              Currently unavailable
                            </span>
                          )}

                          <div className="cart-item-actions">
                            <div className="cart-quantity">
                              <button
                                type="button"
                                onClick={() =>
                                  void updateQuantity(
                                    item,
                                    item.quantity - 1
                                  )
                                }
                                disabled={
                                  actionLoading || item.quantity <= 1
                                }
                                aria-label={`Decrease ${item.name} quantity`}
                              >
                                −
                              </button>

                              <span>{item.quantity}</span>

                              <button
                                type="button"
                                onClick={() =>
                                  void updateQuantity(
                                    item,
                                    item.quantity + 1
                                  )
                                }
                                disabled={
                                  actionLoading || !item.is_available
                                }
                                aria-label={`Increase ${item.name} quantity`}
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              className="cart-remove-button"
                              onClick={() => void removeFromCart(item)}
                              disabled={actionLoading}
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        <strong className="cart-item-total">
                          {formatPrice(item.line_total)}
                        </strong>
                      </article>
                    ))}
                  </div>

                  <div className="cart-summary">
                    <div className="cart-summary-row">
                      <span>Items</span>
                      <strong>{cart.item_count}</strong>
                    </div>

                    <div className="cart-summary-total">
                      <span>Subtotal</span>
                      <strong>{formatPrice(cart.subtotal)}</strong>
                    </div>

                    <p className="cart-checkout-note">
                      Delivery fees, if applicable, are not included.
                    </p>

                    <button
                      type="button"
                      className="cart-clear-button"
                      onClick={() => void clearCart()}
                      disabled={actionLoading}
                    >
                      Clear Cart
                    </button>
                  </div>
                </>
              ) : (
                <div className="cart-empty">
                  <div className="cart-empty-icon">🛒</div>
                  <h3>Your cart is empty</h3>
                  <p>Add something delicious from this shop!</p>
                </div>
              )}
            </div>

            <footer className="cart-modal-footer">
              {cart?.items.length ? (
                <Link
                  to={`/checkout/${shop_id}`}
                  className="checkout-primary-button"
                  onClick={() => setIsCartOpen(false)}
                >
                  Proceed to Checkout
                </Link>
              ) : null}

              <button
                type="button"
                className="cart-continue-button"
                onClick={() => setIsCartOpen(false)}
              >
                Continue Shopping
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
};

export default ShopDetailsPage;
