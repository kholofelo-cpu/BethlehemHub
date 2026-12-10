import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';

import PageHeader from '../components/layout/common/PageHeader';
import api from '../services/api';

interface CartItem {
  cart_item_id: string;
  item_id: string;
  name: string;
  quantity: number;
  price: number;
  line_total: number;
}

interface CartResponse {
  success: boolean;
  cart: {
    cart_id: string;
    shop_id: string;
  } | null;
  items: CartItem[];
  subtotal: number;
}

interface Order {
  order_id: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_method: string;
  payment_status: string;
  status: string;
}

interface OrderResponse {
  success: boolean;
  message?: string;
  order?: Order;
}

type PaymentMethod = 'CASH' | 'CARD' | 'EFT';

const DELIVERY_FEE = 30;

const formatCurrency = (amount: number): string =>
  `R${amount.toFixed(2)}`;

const CheckoutPage = () => {
  const { shop_id } = useParams<{ shop_id: string }>();

  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('CASH');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  const total = subtotal + DELIVERY_FEE;

  useEffect(() => {
    const loadCart = async () => {
      if (!shop_id) {
        setError('The shop could not be identified.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const response = await api.get<CartResponse>(
          `/api/cart/${shop_id}`,
        );

        setItems(response.items || []);
        setSubtotal(Number(response.subtotal) || 0);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load your shopping cart.';

        setError(message);
      } finally {
        setLoading(false);
      }
    };

    void loadCart();
  }, [shop_id]);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!shop_id) {
      setError('The shop could not be identified.');
      return;
    }

    if (!deliveryAddress.trim()) {
      setError('Please enter your delivery address.');
      return;
    }

    if (items.length === 0) {
      setError('Your cart is empty. Add items before checking out.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const response = await api.post<OrderResponse>(
        `/api/orders/${shop_id}`,
        {
          delivery_address: deliveryAddress.trim(),
          payment_method: paymentMethod,
        },
      );

      if (!response.success || !response.order) {
        throw new Error(
          response.message || 'Unable to place your order.',
        );
      }

      setOrder(response.order);
      setItems([]);
      setSubtotal(0);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Something went wrong while placing your order.';

      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="checkout-page">
        <PageHeader
          title="Checkout"
          description="Review your order before placing it."
        />
        <p>Loading your cart...</p>
      </div>
    );
  }

  if (order) {
    return (
      <div className="checkout-page">
        <PageHeader
          title="Order Confirmed"
          description="Your food order has been placed successfully."
        />

        <section className="checkout-confirmation">
          <div className="checkout-success-icon">✓</div>

          <h2>Thank you for your order!</h2>

          <p>Your order has been submitted successfully.</p>

          <div className="checkout-confirmation-details">
            <p>
              <strong>Order number:</strong> {order.order_id}
            </p>

            <p>
              <strong>Payment method:</strong>{' '}
              {order.payment_method}
            </p>

            <p>
              <strong>Payment status:</strong>{' '}
              {order.payment_status.replace(/_/g, ' ')}
            </p>

            <p>
              <strong>Order status:</strong>{' '}
              {order.status.replace(/_/g, ' ')}
            </p>

            <p>
              <strong>Total:</strong>{' '}
              {formatCurrency(Number(order.total))}
            </p>
          </div>

          <Link to="/shops" className="checkout-primary-button">
            Browse More Shops
          </Link>
        </section>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="checkout-page">
        <PageHeader
          title="Checkout"
          description="Review your order before placing it."
        />

        {error && (
          <div className="checkout-error" role="alert">
            {error}
          </div>
        )}

        <section className="checkout-empty">
          <h2>Your cart is empty</h2>
          <p>Add some food items before proceeding to checkout.</p>

          <Link to="/shops" className="checkout-primary-button">
            Browse Shops
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <PageHeader
        title="Checkout"
        description="Review your order before placing it."
      />

      <Link
        to={`/shops/${shop_id}`}
        className="checkout-back-link"
      >
        ← Back to Shop
      </Link>

      {error && (
        <div className="checkout-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="checkout-layout">
          <div className="checkout-main">
            <section className="checkout-section">
              <h2 className="checkout-section-heading">
                Delivery Address
              </h2>

              <label
                htmlFor="delivery-address"
                className="checkout-label"
              >
                Where should we deliver your order?
              </label>

              <textarea
                id="delivery-address"
                className="checkout-address-input"
                value={deliveryAddress}
                onChange={(event) =>
                  setDeliveryAddress(event.target.value)
                }
                placeholder="Enter your full delivery address..."
                rows={4}
                maxLength={500}
                required
              />

              <p className="checkout-field-hint">
                Please provide a complete address for delivery.
              </p>
            </section>

            <section className="checkout-section">
              <h2 className="checkout-section-heading">
                Payment Method
              </h2>

              <div className="checkout-payment-options">
                <label className="checkout-payment-option">
                  <input
                    type="radio"
                    name="payment-method"
                    value="CASH"
                    checked={paymentMethod === 'CASH'}
                    onChange={() => setPaymentMethod('CASH')}
                  />
                  <span>
                    <strong>Cash</strong>
                    <small>Pay with cash on delivery.</small>
                  </span>
                </label>

                <label className="checkout-payment-option">
                  <input
                    type="radio"
                    name="payment-method"
                    value="CARD"
                    checked={paymentMethod === 'CARD'}
                    onChange={() => setPaymentMethod('CARD')}
                  />
                  <span>
                    <strong>Card</strong>
                    <small>Pay by card.</small>
                  </span>
                </label>

                <label className="checkout-payment-option">
                  <input
                    type="radio"
                    name="payment-method"
                    value="EFT"
                    checked={paymentMethod === 'EFT'}
                    onChange={() => setPaymentMethod('EFT')}
                  />
                  <span>
                    <strong>EFT</strong>
                    <small>Pay by electronic funds transfer.</small>
                  </span>
                </label>
              </div>
            </section>
          </div>

          <aside className="checkout-summary">
            <h2 className="checkout-section-heading">
              Order Summary
            </h2>

            <div className="checkout-summary-items">
              {items.map((item) => (
                <div
                  key={item.cart_item_id}
                  className="checkout-summary-item"
                >
                  <div>
                    <strong>{item.name}</strong>
                    <p>
                      {item.quantity} ×{' '}
                      {formatCurrency(Number(item.price))}
                    </p>
                  </div>

                  <strong>
                    {formatCurrency(Number(item.line_total))}
                  </strong>
                </div>
              ))}
            </div>

            <div className="checkout-summary-calculations">
              <div>
                <span>Subtotal</span>
                <strong>{formatCurrency(subtotal)}</strong>
              </div>

              <div>
                <span>Delivery fee</span>
                <strong>{formatCurrency(DELIVERY_FEE)}</strong>
              </div>

              <div className="checkout-total">
                <span>Total</span>
                <strong>{formatCurrency(total)}</strong>
              </div>
            </div>

            <button
              type="submit"
              className="checkout-primary-button checkout-submit-button"
              disabled={submitting}
            >
              {submitting ? 'Placing Order...' : 'Place Order'}
            </button>

            <p className="checkout-secure-note">
              Please check your delivery address and order details
              before placing your order.
            </p>
          </aside>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;