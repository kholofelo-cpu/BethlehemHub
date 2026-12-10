
import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';

type OrderStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY'
  | 'ON_THE_WAY'
  | 'DELIVERED'
  | 'CANCELLED';

interface OrderItem {
  item_id: string;
  name: string;
  quantity: number;
  price_at_time: number;
  line_total: number;
}

interface DriverDelivery {
  order_id: string;
  shop_id: string;
  shop_name: string;
  shop_address?: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  status: OrderStatus;
  delivery_type: string;
  delivery_fee: number;
  subtotal: number;
  total: number;
  delivery_address: string | null;
  payment_method: string;
  payment_status: string;
  created_at: string;
  items: OrderItem[];
}

interface DeliveriesResponse {
  success: boolean;
  orders: DriverDelivery[];
}

interface DeliveryDetailsResponse {
  success: boolean;
  order: DriverDelivery;
}

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
  }).format(Number(amount) || 0);

const formatDate = (date: string): string =>
  new Date(date).toLocaleString('en-ZA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

const formatStatus = (status: string): string =>
  status.replaceAll('_', ' ');

const getErrorMessage = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';

const DriverDashboardPage = () => {
  const [deliveries, setDeliveries] = useState<DriverDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedDelivery, setSelectedDelivery] =
    useState<DriverDelivery | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');

  useEffect(() => {
    let active = true;

    api
      .get<DeliveriesResponse>('/api/driver/orders')
      .then((response) => {
        if (active) {
          setDeliveries(response.orders || []);
          setError('');
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(getErrorMessage(requestError));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const refreshDeliveries = useCallback(() => {
    setError('');
    setLoading(true);
    setReloadKey((current) => current + 1);
  }, []);

  const viewDeliveryDetails = async (orderId: string) => {
    setDetailsLoading(true);
    setDetailsError('');
    setSelectedDelivery(null);

    try {
      const response = await api.get<DeliveryDetailsResponse>(
        `/api/driver/orders/${orderId}`
      );

      setSelectedDelivery(response.order);
    } catch (requestError: unknown) {
      setDetailsError(getErrorMessage(requestError));
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDeliveryDetails = () => {
    setSelectedDelivery(null);
    setDetailsError('');
  };

  const countByStatus = (status: OrderStatus): number =>
    deliveries.filter((delivery) => delivery.status === status).length;

  const activeDeliveries = deliveries.filter(
    (delivery) =>
      delivery.status !== 'DELIVERED' &&
      delivery.status !== 'CANCELLED'
  ).length;

  return (
    <main className="food-owner-dashboard driver-dashboard">
      <header className="food-owner-dashboard-header">
        <div>
          <h1>Driver Dashboard</h1>
          <p>View and manage your assigned delivery information.</p>
        </div>

        <button
          type="button"
          className="food-owner-primary-button"
          onClick={refreshDeliveries}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh Deliveries'}
        </button>
      </header>

      <section className="food-owner-dashboard-summary">
        <div className="food-owner-summary-card">
          <span>Total Assigned</span>
          <strong>{deliveries.length}</strong>
        </div>

        <div className="food-owner-summary-card">
          <span>Active Deliveries</span>
          <strong>{activeDeliveries}</strong>
        </div>

        <div className="food-owner-summary-card">
          <span>Out for Delivery</span>
          <strong>{countByStatus('ON_THE_WAY')}</strong>
        </div>

        <div className="food-owner-summary-card">
          <span>Completed</span>
          <strong>{countByStatus('DELIVERED')}</strong>
        </div>
      </section>

      <section className="food-owner-orders-section">
        <div className="food-owner-section-heading">
          <div>
            <h2>My Assigned Deliveries</h2>
            <p>
              Only deliveries assigned to your driver account are displayed.
            </p>
          </div>
        </div>

        {loading && (
          <p className="food-owner-message">
            Loading your assigned deliveries...
          </p>
        )}

        {!loading && error && (
          <div className="food-owner-error">
            <p>{error}</p>
            <button type="button" onClick={refreshDeliveries}>
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && deliveries.length === 0 && (
          <div className="food-owner-empty">
            <h3>No assigned deliveries</h3>
            <p>
              You do not currently have any deliveries assigned to you.
            </p>
          </div>
        )}

        {!loading && !error && deliveries.length > 0 && (
          <div className="food-owner-orders">
            {deliveries.map((delivery) => (
              <article
                className="food-owner-order-card"
                key={delivery.order_id}
              >
                <div className="food-owner-order-header">
                  <div>
                    <h3>
                      Delivery #
                      {delivery.order_id.slice(0, 8).toUpperCase()}
                    </h3>
                    <p>{delivery.shop_name}</p>
                  </div>

                  <span
                    className={`food-owner-order-status status-${delivery.status.toLowerCase()}`}
                  >
                    {formatStatus(delivery.status)}
                  </span>
                </div>

                <div className="food-owner-order-meta">
                  <p>
                    <strong>Customer:</strong>{' '}
                    {delivery.customer_name || 'Customer'}
                  </p>

                  <p>
                    <strong>Delivery address:</strong>{' '}
                    {delivery.delivery_address || 'Not provided'}
                  </p>

                  <p>
                    <strong>Assigned order date:</strong>{' '}
                    {formatDate(delivery.created_at)}
                  </p>

                  <p>
                    <strong>Items:</strong>{' '}
                    {delivery.items?.length || 0}
                  </p>

                  <p>
                    <strong>Order total:</strong>{' '}
                    {formatCurrency(delivery.total)}
                  </p>
                </div>

                <div className="food-owner-order-actions">
                  <button
                    type="button"
                    className="food-owner-primary-button"
                    onClick={() =>
                      viewDeliveryDetails(delivery.order_id)
                    }
                  >
                    View Delivery Details
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {detailsLoading && (
        <p className="food-owner-message">
          Loading delivery details...
        </p>
      )}

      {detailsError && (
        <div className="food-owner-error">
          <p>{detailsError}</p>
          <button type="button" onClick={closeDeliveryDetails}>
            Close
          </button>
        </div>
      )}

      {selectedDelivery && (
        <section className="food-owner-order-details">
          <div className="food-owner-order-details-header">
            <div>
              <h2>
                Delivery #
                {selectedDelivery.order_id.slice(0, 8).toUpperCase()}
              </h2>
              <p>{selectedDelivery.shop_name}</p>
            </div>

            <button type="button" onClick={closeDeliveryDetails}>
              Close Details
            </button>
          </div>

          <div className="food-owner-order-detail-grid">
            <div>
              <h3>Customer Information</h3>
              <p>{selectedDelivery.customer_name || 'Customer'}</p>
              <p>{selectedDelivery.customer_email}</p>
            </div>

            <div>
              <h3>Shop Information</h3>
              <p>{selectedDelivery.shop_name}</p>
              <p>
                {selectedDelivery.shop_address ||
                  'Shop address not available'}
              </p>
            </div>

            <div>
              <h3>Delivery Destination</h3>
              <p>
                {selectedDelivery.delivery_address ||
                  'Delivery address not provided'}
              </p>
            </div>

            <div>
              <h3>Delivery Status</h3>
              <p>
                <strong>
                  {formatStatus(selectedDelivery.status)}
                </strong>
              </p>
              <p>
                <strong>Order date:</strong>{' '}
                {formatDate(selectedDelivery.created_at)}
              </p>
              <p>
                <strong>Delivery type:</strong>{' '}
                {selectedDelivery.delivery_type}
              </p>
            </div>

            <div>
              <h3>Payment Information</h3>
              <p>
                <strong>Method:</strong>{' '}
                {selectedDelivery.payment_method}
              </p>
              <p>
                <strong>Payment status:</strong>{' '}
                {selectedDelivery.payment_status}
              </p>
            </div>
          </div>

          <div className="food-owner-order-items">
            <h3>Order Items</h3>

            {selectedDelivery.items?.length ? (
              <div className="food-owner-order-item-list">
                {selectedDelivery.items.map((item) => (
                  <div
                    className="food-owner-order-item"
                    key={item.item_id}
                  >
                    <div>
                      <strong>{item.name}</strong>
                      <p>
                        {item.quantity} ×{' '}
                        {formatCurrency(item.price_at_time)}
                      </p>
                    </div>

                    <strong>
                      {formatCurrency(item.line_total)}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <p>No order items were found.</p>
            )}
          </div>

          <div className="food-owner-order-totals">
            <p>
              <span>Subtotal</span>
              <strong>
                {formatCurrency(selectedDelivery.subtotal)}
              </strong>
            </p>

            <p>
              <span>Delivery Fee</span>
              <strong>
                {formatCurrency(selectedDelivery.delivery_fee)}
              </strong>
            </p>

            <p className="food-owner-order-grand-total">
              <span>Total</span>
              <strong>
                {formatCurrency(selectedDelivery.total)}
              </strong>
            </p>
          </div>

          <p className="driver-dashboard-notice">
            Delivery status is managed by the food owner. Contact the shop
            if an order status needs to be updated.
          </p>
        </section>
      )}
    </main>
  );
};

export default DriverDashboardPage;
