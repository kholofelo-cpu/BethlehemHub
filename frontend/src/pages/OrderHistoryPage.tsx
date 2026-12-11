
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import api from '../services/api';

interface OrderItem {
  item_id: string;
  name: string;
  quantity: number;
  price_at_time: number | string;
  line_total: number | string;
}

interface OrderStatusHistory {
  previous_status: string | null;
  new_status: string;
  changed_at: string;
}

interface FoodOrder {
  order_id: string;
  shop_id: string;
  shop_name: string;
  status: string;
  delivery_type: string;
  delivery_fee: number | string;
  subtotal: number | string;
  total: number | string;
  delivery_address: string | null;
  payment_method: string;
  payment_status: string;
  created_at: string;
  items: OrderItem[];
  status_history?: OrderStatusHistory[];
}

interface OrderHistoryResponse {
  success: boolean;
  orders: FoodOrder[];
}

interface TimelineStage {
  status: string;
  label: string;
}

const DELIVERY_STAGES: TimelineStage[] = [
  { status: 'PENDING', label: 'Order placed' },
  { status: 'ACCEPTED', label: 'Order accepted' },
  { status: 'PREPARING', label: 'Preparing your order' },
  { status: 'READY', label: 'Order ready' },
  { status: 'ON_THE_WAY', label: 'Out for delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
];

const PICKUP_STAGES: TimelineStage[] = [
  { status: 'PENDING', label: 'Order placed' },
  { status: 'ACCEPTED', label: 'Order accepted' },
  { status: 'PREPARING', label: 'Preparing your order' },
  { status: 'READY', label: 'Ready for collection' },
  { status: 'DELIVERED', label: 'Collected' },
];

const formatCurrency = (amount: number | string) =>
  `R${Number(amount).toFixed(2)}`;

const formatDate = (date: string) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Date unavailable';
  }

  return parsedDate.toLocaleString('en-ZA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatStatus = (status: string) =>
  status.replace(/_/g, ' ');

const OrderProgress = ({ order }: { order: FoodOrder }) => {
  const history = order.status_history || [];
  const isCancelled = order.status === 'CANCELLED';
  const isPickup = order.delivery_type === 'PICKUP';

  const stages = isPickup ? PICKUP_STAGES : DELIVERY_STAGES;

  const currentStageIndex = stages.findIndex(
    (stage) => stage.status === order.status
  );

  const cancellationEvent = history.find(
    (event) => event.new_status === 'CANCELLED'
  );

  return (
    <section className="order-history-progress">
      <h3>Order Progress</h3>

      {isCancelled && (
        <div
          className="order-history-cancelled"
          role="status"
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            borderRadius: '8px',
            background: '#fff1f0',
            color: '#b42318',
          }}
        >
          <strong>Order cancelled</strong>
          {cancellationEvent && (
            <p style={{ margin: '5px 0 0' }}>
              {formatDate(cancellationEvent.changed_at)}
            </p>
          )}
        </div>
      )}

      <div
        className="order-history-timeline"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0',
        }}
      >
        {stages.map((stage, index) => {
          const event = history.find(
            (entry) => entry.new_status === stage.status
          );

          const isCurrent = order.status === stage.status;

          const isCompleted =
            Boolean(event) ||
            (!isCancelled &&
              currentStageIndex !== -1 &&
              index <= currentStageIndex);

          const isPending = !isCompleted;

          const eventDate =
            event?.changed_at ||
            (stage.status === 'PENDING' ? order.created_at : null);

          return (
            <div
              key={stage.status}
              className={`order-history-timeline-stage ${
                isCompleted ? 'completed' : 'pending'
              } ${isCurrent ? 'current' : ''}`}
              style={{
                display: 'flex',
                gap: '12px',
                minHeight: '62px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  width: '22px',
                  flexShrink: 0,
                }}
              >
                <span
                  aria-label={isCompleted ? 'Completed' : 'Not completed'}
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    border: `2px solid ${
                      isCompleted ? '#16a34a' : '#cbd5e1'
                    }`,
                    background: isCompleted ? '#16a34a' : '#ffffff',
                    display: 'block',
                    boxSizing: 'border-box',
                  }}
                />

                {index < stages.length - 1 && (
                  <span
                    style={{
                      width: '2px',
                      flex: 1,
                      minHeight: '35px',
                      background: isCompleted ? '#16a34a' : '#e2e8f0',
                    }}
                  />
                )}
              </div>

              <div style={{ paddingBottom: '16px' }}>
                <strong
                  style={{
                    display: 'block',
                    color: isPending ? '#64748b' : '#17243a',
                  }}
                >
                  {stage.label}
                  {isCurrent && !isCancelled && ' (Current)'}
                </strong>

                {eventDate && (
                  <span
                    style={{
                      display: 'block',
                      marginTop: '4px',
                      fontSize: '0.85rem',
                      color: '#64748b',
                    }}
                  >
                    {formatDate(eventDate)}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {history.length === 0 && (
        <p
          style={{
            fontSize: '0.85rem',
            color: '#64748b',
            marginTop: '8px',
          }}
        >
          Detailed status timestamps are not available for this older order.
        </p>
      )}
    </section>
  );
};

const OrderHistoryPage = () => {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadOrders = async () => {
      try {
        setLoading(true);
        setError('');

        const response =
          await api.get<OrderHistoryResponse>('/api/orders');

        if (isMounted) {
          setOrders(response.orders || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load your order history.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadOrders();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="order-history-page">
      <div className="order-history-header">
        <div>
          <p className="order-history-eyebrow">YOUR ACCOUNT</p>
          <h1>My Orders</h1>
          <p>View your current and previous food orders.</p>
        </div>

        <Link to="/shops" className="order-history-browse-link">
          Browse Shops
        </Link>
      </div>

      {loading && (
        <div className="order-history-message">
          Loading your orders...
        </div>
      )}

      {!loading && error && (
        <div className="order-history-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="order-history-empty">
          <h2>No orders yet</h2>
          <p>
            Your food orders will appear here once you place an order.
          </p>
          <Link to="/shops" className="order-history-browse-link">
            Explore Food Shops
          </Link>
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="order-history-list">
          {orders.map((order) => (
            <article
              className="order-history-card"
              key={order.order_id}
            >
              <div className="order-history-card-header">
                <div>
                  <h2>{order.shop_name}</h2>
                  <p className="order-history-date">
                    {formatDate(order.created_at)}
                  </p>
                  <p className="order-history-reference">
                    Order #{order.order_id.slice(0, 8).toUpperCase()}
                  </p>
                </div>

                <span
                  className={`order-history-status order-status-${order.status.toLowerCase()}`}
                >
                  {formatStatus(order.status)}
                </span>
              </div>

              <OrderProgress order={order} />

              <div className="order-history-items">
                <h3>Order Summary</h3>

                {order.items.map((item) => (
                  <div
                    className="order-history-item"
                    key={item.item_id}
                  >
                    <div>
                      <span className="order-history-item-name">
                        {item.name}
                      </span>
                      <span className="order-history-item-quantity">
                        Quantity: {item.quantity}
                      </span>
                    </div>

                    <strong>
                      {formatCurrency(item.line_total)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="order-history-details">
                <div>
                  <span>Delivery type</span>
                  <strong>{formatStatus(order.delivery_type)}</strong>
                </div>

                <div>
                  <span>Payment method</span>
                  <strong>{order.payment_method}</strong>
                </div>

                <div>
                  <span>Payment status</span>
                  <strong>
                    {formatStatus(order.payment_status)}
                  </strong>
                </div>

                {order.delivery_address && (
                  <div>
                    <span>Delivery address</span>
                    <strong>{order.delivery_address}</strong>
                  </div>
                )}
              </div>

              <div className="order-history-totals">
                <div>
                  <span>Subtotal</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </div>

                <div>
                  <span>Delivery fee</span>
                  <span>{formatCurrency(order.delivery_fee)}</span>
                </div>

                <div className="order-history-grand-total">
                  <strong>Total</strong>
                  <strong>{formatCurrency(order.total)}</strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderHistoryPage;
