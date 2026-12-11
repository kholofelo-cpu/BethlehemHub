
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import api from '../services/api';

interface SalonBooking {
  booking_id: string;
  shop_id: string;
  shop_name: string;
  service_id: string;
  service_name: string;
  duration_minutes: number;
  service_price: number | string;
  booking_date: string;
  time_slot: string;
  service_location: 'SALON' | 'HOME';
  travel_fee: number | string;
  total: number | string;
  status:
    | 'PENDING'
    | 'ACCEPTED'
    | 'CONFIRMED'
    | 'STARTED'
    | 'COMPLETED'
    | 'REJECTED'
    | 'CANCELLED';
  payment_method: string;
  payment_status: string;
  created_at: string;
}

interface BookingHistoryResponse {
  success: boolean;
  bookings: SalonBooking[];
}

const formatCurrency = (amount: number | string) =>
  `R${Number(amount).toFixed(2)}`;

const formatStatus = (status: string) =>
  status.replace(/_/g, ' ');

const formatDate = (date: string) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Date unavailable';
  }

  return parsedDate.toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const formatTime = (time: string) => {
  if (!time) {
    return 'Time unavailable';
  }

  const [hours, minutes] = time.slice(0, 5).split(':').map(Number);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes)
  ) {
    return time;
  }

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString('en-ZA', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const SalonBookingHistoryPage = () => {
  const [bookings, setBookings] = useState<SalonBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadBookings = async () => {
      try {
        setLoading(true);
        setError('');

        const response =
          await api.get<BookingHistoryResponse>('/api/bookings');

        if (isMounted) {
          setBookings(response.bookings || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load your salon bookings.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadBookings();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="salon-booking-history-page">
      <div className="order-history-header">
        <div>
          <p className="order-history-eyebrow">YOUR ACCOUNT</p>
          <h1>My Salon Bookings</h1>
          <p>
            View your salon appointments and track their latest status.
          </p>
        </div>

        <Link to="/shops" className="order-history-browse-link">
          Browse Salons
        </Link>
      </div>

      {loading && (
        <div className="order-history-message">
          Loading your salon bookings...
        </div>
      )}

      {!loading && error && (
        <div className="order-history-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && bookings.length === 0 && (
        <div className="order-history-empty">
          <h2>No salon bookings yet</h2>
          <p>
            Your salon appointments will appear here once you make a booking.
          </p>
          <Link to="/shops" className="order-history-browse-link">
            Explore Salons
          </Link>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className="order-history-list">
          {bookings.map((booking) => (
            <article
              className="order-history-card"
              key={booking.booking_id}
            >
              <div className="order-history-card-header">
                <div>
                  <h2>{booking.shop_name}</h2>
                  <p className="order-history-date">
                    Appointment: {formatDate(booking.booking_date)}
                  </p>
                  <p className="order-history-reference">
                    Booking #{booking.booking_id.slice(0, 8).toUpperCase()}
                  </p>
                </div>

                <span
                  className={`order-history-status order-status-${booking.status.toLowerCase()}`}
                >
                  {formatStatus(booking.status)}
                </span>
              </div>

              <section className="order-history-items">
                <h3>Appointment Details</h3>

                <div className="order-history-item">
                  <div>
                    <span className="order-history-item-name">
                      {booking.service_name}
                    </span>
                    <span className="order-history-item-quantity">
                      Duration: {booking.duration_minutes} minutes
                    </span>
                  </div>

                  <strong>
                    {formatCurrency(booking.service_price)}
                  </strong>
                </div>
              </section>

              <div className="order-history-details">
                <div>
                  <span>Appointment date</span>
                  <strong>{formatDate(booking.booking_date)}</strong>
                </div>

                <div>
                  <span>Appointment time</span>
                  <strong>{formatTime(booking.time_slot)}</strong>
                </div>

                <div>
                  <span>Service location</span>
                  <strong>
                    {booking.service_location === 'HOME'
                      ? 'At my home'
                      : 'At the salon'}
                  </strong>
                </div>

                <div>
                  <span>Payment method</span>
                  <strong>{booking.payment_method}</strong>
                </div>

                <div>
                  <span>Payment status</span>
                  <strong>{formatStatus(booking.payment_status)}</strong>
                </div>
              </div>

              <div className="order-history-totals">
                <div>
                  <span>Service price</span>
                  <span>{formatCurrency(booking.service_price)}</span>
                </div>

                <div>
                  <span>Travel fee</span>
                  <span>{formatCurrency(booking.travel_fee)}</span>
                </div>

                <div className="order-history-grand-total">
                  <strong>Total</strong>
                  <strong>{formatCurrency(booking.total)}</strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default SalonBookingHistoryPage;
