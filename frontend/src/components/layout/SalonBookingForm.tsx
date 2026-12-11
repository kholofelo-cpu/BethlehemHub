
import { useEffect, useState } from 'react';
import api from '../../services/api';

interface SalonService {
  service_id: string;
  name: string;
  category: string;
  price: number | string;
  duration_minutes: number;
  is_available: boolean;
}

interface SalonBookingFormProps {
  shopId: string;
  services: SalonService[];
  shopActive: boolean;
}

interface AvailabilityResponse {
  success: boolean;
  data: {
    date: string;
    service_id: string;
    duration_minutes: number;
    available_slots: string[];
  };
}

interface BookingResponse {
  success: boolean;
  message: string;
  data?: {
    booking_id?: string;
    status?: string;
    payment_status?: string;
    total?: number | string;
  };
}

interface BookingConfirmation {
  bookingId: string;
  serviceName: string;
  date: string;
  time: string;
  location: ServiceLocation;
  paymentMethod: PaymentMethod;
  servicePrice: number;
  travelFee: number;
  total: number;
  status: string;
}

type ServiceLocation = 'SALON' | 'HOME';
type PaymentMethod = 'CASH' | 'CARD' | 'EFT';

const getLocalDate = (): string => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const formatPrice = (amount: number): string =>
  new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
  }).format(amount);

const formatDate = (date: string): string => {
  const [year, month, day] = date.split('-').map(Number);

  return new Intl.DateTimeFormat('en-ZA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
};

const getLocationLabel = (location: ServiceLocation): string =>
  location === 'HOME' ? 'Home Service' : 'Go to Salon';

const getPaymentLabel = (method: PaymentMethod): string => {
  const labels: Record<PaymentMethod, string> = {
    CASH: 'Cash',
    CARD: 'Card',
    EFT: 'Electronic funds transfer (EFT)',
  };

  return labels[method];
};

const fetchAvailableSlots = async (
  shopId: string,
  serviceId: string,
  bookingDate: string
): Promise<string[]> => {
  const response = await api.get<AvailabilityResponse>(
    `/api/shops/${shopId}/availability?service_id=${encodeURIComponent(
      serviceId
    )}&date=${encodeURIComponent(bookingDate)}`
  );

  return response.data.available_slots || [];
};

const SalonBookingForm = ({
  shopId,
  services,
  shopActive,
}: SalonBookingFormProps) => {
  const availableServices = services.filter(
    (service) => service.is_available
  );

  const [serviceId, setServiceId] = useState('');
  const [bookingDate, setBookingDate] = useState(getLocalDate());
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [serviceLocation, setServiceLocation] =
    useState<ServiceLocation>('SALON');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('CASH');

  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] =
    useState<BookingConfirmation | null>(null);

  const effectiveServiceId =
    serviceId || availableServices[0]?.service_id || '';

  const selectedService = availableServices.find(
    (service) => service.service_id === effectiveServiceId
  );

  const travelFee = serviceLocation === 'HOME' ? 30 : 0;
  const servicePrice = Number(selectedService?.price || 0);
  const total = servicePrice + travelFee;

  useEffect(() => {
    if (!effectiveServiceId || !bookingDate || confirmation) {
      return;
    }

    let active = true;

    void Promise.resolve().then(async () => {
      if (!active) {
        return;
      }

      setLoadingSlots(true);
      setError('');
      setSelectedSlot('');

      try {
        const slots = await fetchAvailableSlots(
          shopId,
          effectiveServiceId,
          bookingDate
        );

        if (active) {
          setAvailableSlots(slots);
        }
      } catch {
        if (active) {
          setAvailableSlots([]);
          setError(
            'Unable to load available appointment times. Please try again.'
          );
        }
      } finally {
        if (active) {
          setLoadingSlots(false);
        }
      }
    });

    return () => {
      active = false;
    };
  }, [shopId, effectiveServiceId, bookingDate, confirmation]);

  const handleBooking = async () => {
    if (!selectedService || !selectedSlot || !shopActive) {
      setError('Please select a service and an available time slot.');
      return;
    }

    const bookingDetails = {
      serviceName: selectedService.name,
      date: bookingDate,
      time: selectedSlot.slice(0, 5),
      location: serviceLocation,
      paymentMethod,
      servicePrice,
      travelFee,
      total,
    };

    setSubmitting(true);
    setError('');

    try {
      const response = await api.post<BookingResponse>(
        '/api/bookings',
        {
          shop_id: shopId,
          service_id: effectiveServiceId,
          booking_date: bookingDate,
          time_slot: selectedSlot,
          service_location: serviceLocation,
          payment_method: paymentMethod,
        }
      );

      setConfirmation({
        bookingId: response.data?.booking_id || '',
        ...bookingDetails,
        total: Number(response.data?.total ?? bookingDetails.total),
        status: response.data?.status || 'PENDING',
      });

      setSelectedSlot('');

      try {
        const slots = await fetchAvailableSlots(
          shopId,
          effectiveServiceId,
          bookingDate
        );

        setAvailableSlots(slots);
      } catch {
        setAvailableSlots([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} Please refresh availability and try again.`
          : 'Unable to create your booking. Please try again.'
      );

      try {
        const slots = await fetchAvailableSlots(
          shopId,
          effectiveServiceId,
          bookingDate
        );

        setAvailableSlots(slots);
      } catch {
        setAvailableSlots([]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setConfirmation(null);
    setSelectedSlot('');
    setError('');
  };

  if (availableServices.length === 0) {
    return (
      <div className="shop-empty-state">
        <h3>No bookable services</h3>
        <p>This salon currently has no available services to book.</p>
      </div>
    );
  }

  return (
    <section className="salon-booking-section">
      <div className="shop-section-heading">
        <div>
          <span className="shop-section-kicker">
            BOOK AN APPOINTMENT
          </span>
          <h2>Reserve your salon visit</h2>
          <p>
            Choose a service, date and available appointment time.
          </p>
        </div>
      </div>

      {!shopActive && !confirmation && (
        <p className="salon-booking-error" role="alert">
          This salon is currently unavailable for bookings.
        </p>
      )}

      {error && (
        <p className="salon-booking-error" role="alert">
          {error}
        </p>
      )}

      {confirmation && (
        <div className="salon-booking-success" role="status">
          <h3>Booking created successfully!</h3>

          <p>
            Your appointment request has been submitted to the salon.
          </p>

          <div className="salon-confirmation-details">
            {confirmation.bookingId && (
              <div>
                <span>Booking reference</span>
                <strong>{confirmation.bookingId}</strong>
              </div>
            )}

            <div>
              <span>Service</span>
              <strong>{confirmation.serviceName}</strong>
            </div>

            <div>
              <span>Appointment date</span>
              <strong>{formatDate(confirmation.date)}</strong>
            </div>

            <div>
              <span>Appointment time</span>
              <strong>{confirmation.time}</strong>
            </div>

            <div>
              <span>Service location</span>
              <strong>
                {getLocationLabel(confirmation.location)}
              </strong>
            </div>

            <div>
              <span>Payment method</span>
              <strong>
                {getPaymentLabel(confirmation.paymentMethod)}
              </strong>
            </div>

            <div>
              <span>Service price</span>
              <strong>
                {formatPrice(confirmation.servicePrice)}
              </strong>
            </div>

            <div>
              <span>Travel fee</span>
              <strong>{formatPrice(confirmation.travelFee)}</strong>
            </div>

            <div className="salon-confirmation-total">
              <span>Total amount</span>
              <strong>{formatPrice(confirmation.total)}</strong>
            </div>

            <div>
              <span>Booking status</span>
              <strong>{confirmation.status}</strong>
            </div>
          </div>

          <p>
            Please wait for the salon owner to review and respond to
            your booking request.
          </p>

          <button
            type="button"
            className="shop-add-button salon-book-again-button"
            onClick={handleBookAnother}
          >
            Book Another Appointment
          </button>
        </div>
      )}

      {!confirmation && (
        <div className="salon-booking-form">
          <div className="salon-booking-field">
            <label htmlFor="salon-service">Choose a service</label>

            <select
              id="salon-service"
              value={effectiveServiceId}
              onChange={(event) => {
                setServiceId(event.target.value);
              }}
              disabled={!shopActive || submitting}
            >
              {availableServices.map((service) => (
                <option
                  key={service.service_id}
                  value={service.service_id}
                >
                  {service.name} — {formatPrice(Number(service.price))}
                </option>
              ))}
            </select>
          </div>

          {selectedService && (
            <div className="salon-booking-service-summary">
              <strong>{selectedService.name}</strong>
              <span>{selectedService.duration_minutes} minutes</span>
              <span>{formatPrice(servicePrice)}</span>
            </div>
          )}

          <div className="salon-booking-field">
            <label htmlFor="salon-booking-date">
              Appointment date
            </label>

            <input
              id="salon-booking-date"
              type="date"
              min={getLocalDate()}
              value={bookingDate}
              onChange={(event) => {
                setBookingDate(event.target.value);
              }}
              disabled={!shopActive || submitting}
            />
          </div>

          <div className="salon-booking-field">
            <label>Available appointment times</label>

            {loadingSlots ? (
              <p>Checking available times...</p>
            ) : availableSlots.length > 0 ? (
              <div className="salon-time-slots">
                {availableSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    className={
                      selectedSlot === slot
                        ? 'salon-time-slot selected'
                        : 'salon-time-slot'
                    }
                    onClick={() => setSelectedSlot(slot)}
                    disabled={!shopActive || submitting}
                  >
                    {slot.slice(0, 5)}
                  </button>
                ))}
              </div>
            ) : (
              <p className="salon-no-slots">
                No available appointment times for this date. Please
                choose another date.
              </p>
            )}
          </div>

          <div className="salon-booking-field">
            <label htmlFor="salon-service-location">
              Service location
            </label>

            <select
              id="salon-service-location"
              value={serviceLocation}
              onChange={(event) =>
                setServiceLocation(
                  event.target.value as ServiceLocation
                )
              }
              disabled={!shopActive || submitting}
            >
              <option value="SALON">
                At the salon — No travel fee
              </option>
              <option value="HOME">
                At my home — R30 travel fee
              </option>
            </select>
          </div>

          <div className="salon-booking-field">
            <label htmlFor="salon-payment-method">
              Payment method
            </label>

            <select
              id="salon-payment-method"
              value={paymentMethod}
              onChange={(event) =>
                setPaymentMethod(
                  event.target.value as PaymentMethod
                )
              }
              disabled={!shopActive || submitting}
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="EFT">
                Electronic funds transfer (EFT)
              </option>
            </select>
          </div>

          {selectedService && (
            <div className="salon-booking-total">
              <div>
                <span>Service price</span>
                <strong>{formatPrice(servicePrice)}</strong>
              </div>

              <div>
                <span>Travel fee</span>
                <strong>{formatPrice(travelFee)}</strong>
              </div>

              <div className="salon-booking-grand-total">
                <span>Total</span>
                <strong>{formatPrice(total)}</strong>
              </div>
            </div>
          )}

          <p className="salon-booking-payment-note">
            EFT bookings await payment verification. Cash and card
            bookings are recorded as unpaid until payment is completed.
          </p>

          <button
            type="button"
            className="shop-add-button salon-booking-submit"
            onClick={() => void handleBooking()}
            disabled={
              !shopActive ||
              !selectedService ||
              !selectedSlot ||
              loadingSlots ||
              submitting
            }
          >
            {submitting ? 'Creating booking...' : 'Confirm Appointment'}
          </button>
        </div>
      )}
    </section>
  );
};

export default SalonBookingForm;
