
import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';

type BookingStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'CONFIRMED'
  | 'STARTED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

interface SalonBooking {
  booking_id: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  shop_id: string;
  shop_name: string;
  service_id: string;
  service_name: string;
  duration_minutes: number;
  service_price: number;
  booking_date: string;
  time_slot: string;
  service_location: 'SALON' | 'HOME';
  travel_fee: number;
  total: number;
  status: BookingStatus;
  payment_method: string;
  payment_status: string;
  created_at: string;
}

interface BookingsResponse {
  success: boolean;
  bookings: SalonBooking[];
}

interface BookingDetailsResponse {
  success: boolean;
  booking: SalonBooking;
}

interface UpdateBookingResponse {
  success: boolean;
  message: string;
  booking: Partial<SalonBooking>;
}

type StatusFilter = 'ALL' | BookingStatus;

const STATUS_FILTERS: StatusFilter[] = [
  'ALL',
  'PENDING',
  'ACCEPTED',
  'CONFIRMED',
  'STARTED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
  }).format(Number(amount) || 0);

const formatStatus = (status: string): string =>
  status.replaceAll('_', ' ');

const formatBookingDate = (date: string): string => {
  const datePart = date.slice(0, 10);
  const parsedDate = new Date(`${datePart}T00:00:00`);

  return parsedDate.toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const getErrorMessage = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';

const getAvailableActions = (
  booking: SalonBooking
): Array<{ status: BookingStatus; label: string }> => {
  switch (booking.status) {
    case 'PENDING':
      return [
        { status: 'ACCEPTED', label: 'Accept Booking' },
        { status: 'REJECTED', label: 'Reject Booking' },
        { status: 'CANCELLED', label: 'Cancel Booking' },
      ];

    case 'ACCEPTED':
      return [
        { status: 'CONFIRMED', label: 'Confirm Booking' },
        { status: 'CANCELLED', label: 'Cancel Booking' },
      ];

    case 'CONFIRMED':
      return [
        { status: 'STARTED', label: 'Start Appointment' },
        { status: 'CANCELLED', label: 'Cancel Booking' },
      ];

    case 'STARTED':
      return [{ status: 'COMPLETED', label: 'Complete Appointment' }];

    default:
      return [];
  }
};

const SalonOwnerDashboardPage = () => {
  const [bookings, setBookings] = useState<SalonBooking[]>([]);
  const [selectedStatus, setSelectedStatus] =
    useState<StatusFilter>('ALL');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedBooking, setSelectedBooking] =
    useState<SalonBooking | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');

  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState('');
  const [statusUpdateSuccess, setStatusUpdateSuccess] = useState('');

  useEffect(() => {
    let active = true;

    api
      .get<BookingsResponse>('/api/bookings/owner')
      .then((response) => {
        if (active) {
          setBookings(response.bookings || []);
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

  const refreshBookings = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadKey((current) => current + 1);
  }, []);

  const viewBookingDetails = async (bookingId: string) => {
    setDetailsLoading(true);
    setDetailsError('');
    setStatusUpdateError('');
    setStatusUpdateSuccess('');
    setSelectedBooking(null);

    try {
      const response = await api.get<BookingDetailsResponse>(
        `/api/bookings/owner/${bookingId}`
      );

      setSelectedBooking(response.booking);
    } catch (requestError: unknown) {
      setDetailsError(getErrorMessage(requestError));
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeBookingDetails = () => {
    setSelectedBooking(null);
    setDetailsError('');
    setStatusUpdateError('');
    setStatusUpdateSuccess('');
  };

  const updateBookingStatus = async (nextStatus: BookingStatus) => {
    if (!selectedBooking || updatingStatus) {
      return;
    }

    const bookingId = selectedBooking.booking_id;

    setUpdatingStatus(true);
    setStatusUpdateError('');
    setStatusUpdateSuccess('');

    try {
      const response = await api.patch<UpdateBookingResponse>(
        `/api/bookings/${bookingId}/status`,
        { status: nextStatus }
      );

      const updatedBooking = response.booking;

      setSelectedBooking((current) =>
        current
          ? {
              ...current,
              ...updatedBooking,
              status: updatedBooking.status || nextStatus,
            }
          : current
      );

      setBookings((currentBookings) =>
        currentBookings.map((booking) =>
          booking.booking_id === bookingId
            ? {
                ...booking,
                ...updatedBooking,
                status: updatedBooking.status || nextStatus,
              }
            : booking
        )
      );

      setStatusUpdateSuccess(
        response.message || 'Booking status updated successfully.'
      );

      refreshBookings();
    } catch (requestError: unknown) {
      setStatusUpdateError(getErrorMessage(requestError));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filteredBookings =
    selectedStatus === 'ALL'
      ? bookings
      : bookings.filter(
          (booking) => booking.status === selectedStatus
        );

  const countByStatus = (status: BookingStatus): number =>
    bookings.filter((booking) => booking.status === status).length;

  return (
    <main className="salon-owner-dashboard">
      <header className="salon-owner-dashboard-header">
        <div>
          <h1>Salon Owner Dashboard</h1>
          <p>Manage customer appointments and booking requests.</p>
        </div>

        <button
          type="button"
          className="salon-owner-primary-button"
          onClick={refreshBookings}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh Bookings'}
        </button>
      </header>

      <section className="salon-owner-summary">
        <article className="salon-owner-summary-card">
          <span>Total Bookings</span>
          <strong>{bookings.length}</strong>
        </article>

        <article className="salon-owner-summary-card">
          <span>Pending</span>
          <strong>{countByStatus('PENDING')}</strong>
        </article>

        <article className="salon-owner-summary-card">
          <span>Confirmed</span>
          <strong>{countByStatus('CONFIRMED')}</strong>
        </article>

        <article className="salon-owner-summary-card">
          <span>Completed</span>
          <strong>{countByStatus('COMPLETED')}</strong>
        </article>
      </section>

      <section className="salon-owner-bookings-section">
        <div className="salon-owner-section-heading">
          <div>
            <h2>Customer Bookings</h2>
            <p>View and manage appointments at your salon.</p>
          </div>
        </div>

        <div className="salon-owner-filters">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              className={`salon-owner-filter ${
                selectedStatus === status ? 'active' : ''
              }`}
              onClick={() => setSelectedStatus(status)}
            >
              {status === 'ALL' ? 'All Bookings' : formatStatus(status)}
              {' '}
              ({status === 'ALL' ? bookings.length : countByStatus(status)})
            </button>
          ))}
        </div>

        {loading && (
          <p className="salon-owner-message">Loading your bookings...</p>
        )}

        {!loading && error && (
          <div className="salon-owner-error">
            <p>{error}</p>
            <button type="button" onClick={refreshBookings}>
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && filteredBookings.length === 0 && (
          <div className="salon-owner-empty">
            <h3>No bookings found</h3>
            <p>
              {selectedStatus === 'ALL'
                ? 'You do not have any customer bookings yet.'
                : `There are no ${formatStatus(selectedStatus).toLowerCase()} bookings.`}
            </p>
          </div>
        )}

        {!loading && !error && filteredBookings.length > 0 && (
          <div className="salon-owner-booking-list">
            {filteredBookings.map((booking) => (
              <article
                className="salon-owner-booking-card"
                key={booking.booking_id}
              >
                <div className="salon-owner-booking-card-header">
                  <div>
                    <h3>
                      Booking #{booking.booking_id.slice(0, 8).toUpperCase()}
                    </h3>
                    <p>{booking.shop_name}</p>
                  </div>

                  <span
                    className={`salon-owner-status status-${booking.status.toLowerCase()}`}
                  >
                    {formatStatus(booking.status)}
                  </span>
                </div>

                <div className="salon-owner-booking-meta">
                  <p>
                    <strong>Customer:</strong> {booking.customer_name}
                  </p>
                  <p>
                    <strong>Service:</strong> {booking.service_name}
                  </p>
                  <p>
                    <strong>Date:</strong>{' '}
                    {formatBookingDate(booking.booking_date)}
                  </p>
                  <p>
                    <strong>Time:</strong> {booking.time_slot.slice(0, 5)}
                  </p>
                  <p>
                    <strong>Total:</strong> {formatCurrency(booking.total)}
                  </p>
                </div>

                <div className="salon-owner-booking-actions">
                  <button
                    type="button"
                    className="salon-owner-primary-button"
                    onClick={() => viewBookingDetails(booking.booking_id)}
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
        <p className="salon-owner-message">Loading booking details...</p>
      )}

      {detailsError && (
        <div className="salon-owner-error">
          <p>{detailsError}</p>
          <button type="button" onClick={closeBookingDetails}>
            Close
          </button>
        </div>
      )}

      {selectedBooking && (
        <section className="salon-owner-booking-details">
          <div className="salon-owner-details-header">
            <div>
              <h2>
                Booking #{selectedBooking.booking_id.slice(0, 8).toUpperCase()}
              </h2>
              <p>{selectedBooking.shop_name}</p>
            </div>

            <button type="button" onClick={closeBookingDetails}>
              Close Details
            </button>
          </div>

          <div className="salon-owner-detail-grid">
            <div>
              <h3>Customer Information</h3>
              <p>{selectedBooking.customer_name}</p>
              <p>{selectedBooking.customer_email}</p>
            </div>

            <div>
              <h3>Appointment Information</h3>
              <p><strong>Service:</strong> {selectedBooking.service_name}</p>
              <p><strong>Date:</strong> {formatBookingDate(selectedBooking.booking_date)}</p>
              <p><strong>Time:</strong> {selectedBooking.time_slot.slice(0, 5)}</p>
              <p><strong>Duration:</strong> {selectedBooking.duration_minutes} minutes</p>
            </div>

            <div>
              <h3>Service Location</h3>
              <p>
                {selectedBooking.service_location === 'HOME'
                  ? 'Customer home'
                  : 'At the salon'}
              </p>
              <p>
                <strong>Travel fee:</strong>{' '}
                {formatCurrency(selectedBooking.travel_fee)}
              </p>
            </div>

            <div>
              <h3>Payment Information</h3>
              <p><strong>Method:</strong> {selectedBooking.payment_method}</p>
              <p><strong>Payment status:</strong> {selectedBooking.payment_status}</p>
            </div>
          </div>

          <div className="salon-owner-status-management">
            <h3>Manage Booking Status</h3>

            <p>
              Current status:{' '}
              <strong>{formatStatus(selectedBooking.status)}</strong>
            </p>

            {statusUpdateError && (
              <div className="salon-owner-error">
                <p>{statusUpdateError}</p>
              </div>
            )}

            {statusUpdateSuccess && (
              <p className="salon-owner-success" role="status">
                {statusUpdateSuccess}
              </p>
            )}

            {getAvailableActions(selectedBooking).length > 0 ? (
              <div className="salon-owner-booking-actions">
                {getAvailableActions(selectedBooking).map((action) => (
                  <button
                    key={action.status}
                    type="button"
                    className={`salon-owner-action-button action-${action.status.toLowerCase()}`}
                    onClick={() => updateBookingStatus(action.status)}
                    disabled={updatingStatus}
                  >
                    {updatingStatus ? 'Updating...' : action.label}
                  </button>
                ))}
              </div>
            ) : (
              <p>No further status changes are available for this booking.</p>
            )}
          </div>

          <div className="salon-owner-booking-total">
            <p>
              <span>Service price</span>
              <strong>{formatCurrency(selectedBooking.service_price)}</strong>
            </p>
            <p>
              <span>Travel fee</span>
              <strong>{formatCurrency(selectedBooking.travel_fee)}</strong>
            </p>
            <p className="salon-owner-grand-total">
              <span>Total</span>
              <strong>{formatCurrency(selectedBooking.total)}</strong>
            </p>
          </div>
        </section>
      )}
    </main>
  );
};

export default SalonOwnerDashboardPage;
