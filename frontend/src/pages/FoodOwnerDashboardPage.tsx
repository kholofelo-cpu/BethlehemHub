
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

interface FoodOrder {
  order_id: string;
  shop_id: string;
  shop_name: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  status: OrderStatus;
  delivery_type: string;
  delivery_fee: number;
  subtotal: number;
  total: number;
  delivery_address: string;
  payment_method: string;
  payment_status: string;
  created_at: string;
  items: OrderItem[];
}

interface OrdersResponse {
  success: boolean;
  orders: FoodOrder[];
}

interface OrderDetailsResponse {
  success: boolean;
  order: FoodOrder;
}

interface UpdateStatusResponse {
  success: boolean;
  message: string;
  order: Partial<FoodOrder>;
}

const STATUS_FILTERS: Array<'ALL' | OrderStatus> = [
  'ALL',
  'PENDING',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'ON_THE_WAY',
  'DELIVERED',
  'CANCELLED',
];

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

const getAvailableStatusActions = (
  order: FoodOrder
): Array<{ status: OrderStatus; label: string }> => {
  switch (order.status) {
    case 'PENDING':
      return [
        { status: 'ACCEPTED', label: 'Accept Order' },
        { status: 'CANCELLED', label: 'Cancel Order' },
      ];

    case 'ACCEPTED':
      return [
        { status: 'PREPARING', label: 'Start Preparing' },
        { status: 'CANCELLED', label: 'Cancel Order' },
      ];

    case 'PREPARING':
      return [{ status: 'READY', label: 'Mark as Ready' }];

    case 'READY':
      if (order.delivery_type?.toUpperCase() === 'PICKUP') {
        return [{ status: 'DELIVERED', label: 'Mark as Delivered' }];
      }

      if (order.delivery_type?.toUpperCase() === 'DELIVERY') {
        return [{ status: 'ON_THE_WAY', label: 'Out for Delivery' }];
      }

      return [];

    case 'ON_THE_WAY':
      return [{ status: 'DELIVERED', label: 'Mark as Delivered' }];

    case 'DELIVERED':
    case 'CANCELLED':
    default:
      return [];
  }
};

const FoodOwnerDashboard = () => {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [selectedStatus, setSelectedStatus] =
    useState<'ALL' | OrderStatus>('ALL');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedOrder, setSelectedOrder] = useState<FoodOrder | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');

  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState('');
  const [statusUpdateSuccess, setStatusUpdateSuccess] = useState('');

  useEffect(() => {
    let active = true;

    api
      .get<OrdersResponse>('/api/food-owner/orders')
      .then((data) => {
        if (active) {
          setOrders(data.orders || []);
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

  const refreshOrders = useCallback(() => {
    setError('');
    setLoading(true);
    setReloadKey((current) => current + 1);
  }, []);

  const viewOrderDetails = async (orderId: string) => {
    setDetailsLoading(true);
    setDetailsError('');
    setStatusUpdateError('');
    setStatusUpdateSuccess('');
    setSelectedOrder(null);

    try {
      const response = await api.get<OrderDetailsResponse>(
        `/api/food-owner/orders/${orderId}`
      );

      setSelectedOrder(response.order);
    } catch (requestError: unknown) {
      setDetailsError(getErrorMessage(requestError));
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeOrderDetails = () => {
    setSelectedOrder(null);
    setDetailsError('');
    setStatusUpdateError('');
    setStatusUpdateSuccess('');
  };

  const updateOrderStatus = async (nextStatus: OrderStatus) => {
    if (!selectedOrder || updatingStatus) {
      return;
    }

    const orderId = selectedOrder.order_id;

    setUpdatingStatus(true);
    setStatusUpdateError('');
    setStatusUpdateSuccess('');

    try {
      const response = await api.patch<UpdateStatusResponse>(
        `/api/food-owner/orders/${orderId}/status`,
        { status: nextStatus }
      );

      const updatedOrder = response.order;

      setSelectedOrder((current) =>
        current
          ? {
              ...current,
              ...updatedOrder,
              status: updatedOrder.status || nextStatus,
            }
          : current
      );

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.order_id === orderId
            ? {
                ...order,
                ...updatedOrder,
                status: updatedOrder.status || nextStatus,
              }
            : order
        )
      );

      setStatusUpdateSuccess(
        response.message || 'Order status updated successfully.'
      );

      refreshOrders();
    } catch (requestError: unknown) {
      setStatusUpdateError(getErrorMessage(requestError));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filteredOrders =
    selectedStatus === 'ALL'
      ? orders
      : orders.filter((order) => order.status === selectedStatus);

  const countByStatus = (status: OrderStatus): number =>
    orders.filter((order) => order.status === status).length;

  return (
    <main className="food-owner-dashboard">
      <header className="food-owner-dashboard-header">
        <div>
          <h1>Food Owner Dashboard</h1>
          <p>Manage incoming orders for your food shops.</p>
        </div>

        <button
          type="button"
          className="food-owner-primary-button"
          onClick={refreshOrders}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh Orders'}
        </button>
      </header>

      <section className="food-owner-dashboard-summary">
        <div className="food-owner-summary-card">
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </div>

        <div className="food-owner-summary-card">
          <span>Pending</span>
          <strong>{countByStatus('PENDING')}</strong>
        </div>

        <div className="food-owner-summary-card">
          <span>Preparing</span>
          <strong>{countByStatus('PREPARING')}</strong>
        </div>

        <div className="food-owner-summary-card">
          <span>Ready</span>
          <strong>{countByStatus('READY')}</strong>
        </div>
      </section>

      <section className="food-owner-orders-section">
        <div className="food-owner-section-heading">
          <div>
            <h2>Customer Orders</h2>
            <p>View and filter orders placed at your shops.</p>
          </div>
        </div>

        <div className="food-owner-dashboard-filters">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              className={`food-owner-status-filter ${
                selectedStatus === status ? 'active' : ''
              }`}
              onClick={() => setSelectedStatus(status)}
            >
              {status === 'ALL' ? 'All Orders' : formatStatus(status)}
              {status === 'ALL'
                ? ` (${orders.length})`
                : ` (${countByStatus(status)})`}
            </button>
          ))}
        </div>

        {loading && (
          <p className="food-owner-message">Loading your orders...</p>
        )}

        {!loading && error && (
          <div className="food-owner-error">
            <p>{error}</p>
            <button type="button" onClick={refreshOrders}>
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && filteredOrders.length === 0 && (
          <div className="food-owner-empty">
            <h3>No orders found</h3>
            <p>
              {selectedStatus === 'ALL'
                ? 'You do not have any orders yet.'
                : `There are no ${formatStatus(selectedStatus).toLowerCase()} orders.`}
            </p>
          </div>
        )}

        {!loading && !error && filteredOrders.length > 0 && (
          <div className="food-owner-orders">
            {filteredOrders.map((order) => (
              <article className="food-owner-order-card" key={order.order_id}>
                <div className="food-owner-order-header">
                  <div>
                    <h3>
                      Order #{order.order_id.slice(0, 8).toUpperCase()}
                    </h3>
                    <p>{order.shop_name}</p>
                  </div>

                  <span
                    className={`food-owner-order-status status-${order.status.toLowerCase()}`}
                  >
                    {formatStatus(order.status)}
                  </span>
                </div>

                <div className="food-owner-order-meta">
                  <p>
                    <strong>Customer:</strong>{' '}
                    {order.customer_name || 'Customer'}
                  </p>
                  <p>
                    <strong>Date:</strong> {formatDate(order.created_at)}
                  </p>
                  <p>
                    <strong>Items:</strong> {order.items?.length || 0}
                  </p>
                  <p>
                    <strong>Total:</strong> {formatCurrency(order.total)}
                  </p>
                </div>

                <div className="food-owner-order-actions">
                  <button
                    type="button"
                    className="food-owner-primary-button"
                    onClick={() => viewOrderDetails(order.order_id)}
                  >
                    View Details
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {detailsLoading && (
        <div className="food-owner-message">
          Loading order details...
        </div>
      )}

      {detailsError && (
        <div className="food-owner-error">
          <p>{detailsError}</p>
          <button type="button" onClick={closeOrderDetails}>
            Close
          </button>
        </div>
      )}

      {selectedOrder && (
        <section className="food-owner-order-details">
          <div className="food-owner-order-details-header">
            <div>
              <h2>
                Order #{selectedOrder.order_id.slice(0, 8).toUpperCase()}
              </h2>
              <p>{selectedOrder.shop_name}</p>
            </div>

            <button type="button" onClick={closeOrderDetails}>
              Close Details
            </button>
          </div>

          <div className="food-owner-order-detail-grid">
            <div>
              <h3>Customer Information</h3>
              <p>{selectedOrder.customer_name || 'Customer'}</p>
              <p>{selectedOrder.customer_email}</p>
            </div>

            <div>
              <h3>Order Information</h3>
              <p>
                <strong>Status:</strong>{' '}
                {formatStatus(selectedOrder.status)}
              </p>
              <p>
                <strong>Placed:</strong> {formatDate(selectedOrder.created_at)}
              </p>
              <p>
                <strong>Delivery type:</strong>{' '}
                {selectedOrder.delivery_type}
              </p>
            </div>

            <div>
              <h3>Delivery Information</h3>
              <p>
                {selectedOrder.delivery_address ||
                  'No delivery address provided'}
              </p>
            </div>

            <div>
              <h3>Payment Information</h3>
              <p>
                <strong>Method:</strong> {selectedOrder.payment_method}
              </p>
              <p>
                <strong>Payment status:</strong>{' '}
                {selectedOrder.payment_status}
              </p>
            </div>
          </div>

          <div className="food-owner-order-status-management">
            <h3>Manage Order Status</h3>

            <p>
              Current status: <strong>{formatStatus(selectedOrder.status)}</strong>
            </p>

            {statusUpdateError && (
              <div className="food-owner-error">
                <p>{statusUpdateError}</p>
              </div>
            )}

            {statusUpdateSuccess && (
              <p role="status">{statusUpdateSuccess}</p>
            )}

            {getAvailableStatusActions(selectedOrder).length > 0 ? (
              <div className="food-owner-order-actions">
                {getAvailableStatusActions(selectedOrder).map((action) => (
                  <button
                    key={action.status}
                    type="button"
                    className="food-owner-primary-button"
                    onClick={() => updateOrderStatus(action.status)}
                    disabled={updatingStatus}
                  >
                    {updatingStatus ? 'Updating...' : action.label}
                  </button>
                ))}
              </div>
            ) : (
              <p>
                No further status changes are available for this order.
              </p>
            )}
          </div>

          <div className="food-owner-order-items">
            <h3>Order Items</h3>

            {selectedOrder.items?.length ? (
              <div className="food-owner-order-item-list">
                {selectedOrder.items.map((item) => (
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

                    <strong>{formatCurrency(item.line_total)}</strong>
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
              <strong>{formatCurrency(selectedOrder.subtotal)}</strong>
            </p>
            <p>
              <span>Delivery Fee</span>
              <strong>{formatCurrency(selectedOrder.delivery_fee)}</strong>
            </p>
            <p className="food-owner-order-grand-total">
              <span>Total</span>
              <strong>{formatCurrency(selectedOrder.total)}</strong>
            </p>
          </div>
        </section>
      )}
    </main>
  );
};

export default FoodOwnerDashboard;
