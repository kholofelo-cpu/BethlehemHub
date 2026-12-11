
import { useEffect, useState, type FormEvent } from 'react';
import api from '../../services/api';

interface WorkingDay {
  day_of_week: number;
  is_working_day: boolean;
  opening_time: string | null;
  closing_time: string | null;
}

interface WorkingHoursResponse {
  success: boolean;
  data: WorkingDay[];
}

interface WorkingHoursManagerProps {
  shopId: string;
  shopName: string;
}

const DAYS = [
  { day: 1, name: 'Monday' },
  { day: 2, name: 'Tuesday' },
  { day: 3, name: 'Wednesday' },
  { day: 4, name: 'Thursday' },
  { day: 5, name: 'Friday' },
  { day: 6, name: 'Saturday' },
  { day: 7, name: 'Sunday' },
];

const createDefaultHours = (): WorkingDay[] =>
  DAYS.map(({ day }) => ({
    day_of_week: day,
    is_working_day: false,
    opening_time: '08:00',
    closing_time: '17:00',
  }));

const SalonWorkingHoursManager = ({
  shopId,
  shopName,
}: WorkingHoursManagerProps) => {
  const [workingHours, setWorkingHours] =
    useState<WorkingDay[]>(createDefaultHours);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const loadWorkingHours = async () => {
      try {
        const response = await api.get<WorkingHoursResponse>(
          `/api/shops/${shopId}/working-hours`
        );

        if (!active) return;

        const savedHours = response.data || [];

        setWorkingHours(
          DAYS.map(({ day }) => {
            const savedDay = savedHours.find(
              (entry) => entry.day_of_week === day
            );

            if (!savedDay) {
              return createDefaultHours()[day - 1];
            }

            return {
              ...savedDay,
              opening_time: savedDay.opening_time
                ? savedDay.opening_time.slice(0, 5)
                : null,
              closing_time: savedDay.closing_time
                ? savedDay.closing_time.slice(0, 5)
                : null,
            };
          })
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load salon working hours.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadWorkingHours();

    return () => {
      active = false;
    };
  }, [shopId]);

  const updateDay = (
    dayOfWeek: number,
    changes: Partial<WorkingDay>
  ) => {
    setWorkingHours((previous) =>
      previous.map((day) =>
        day.day_of_week === dayOfWeek
          ? { ...day, ...changes }
          : day
      )
    );

    setError('');
    setSuccess('');
  };

  const handleWorkingDayChange = (
    day: WorkingDay,
    isWorkingDay: boolean
  ) => {
    updateDay(day.day_of_week, {
      is_working_day: isWorkingDay,
      opening_time: isWorkingDay ? day.opening_time || '08:00' : null,
      closing_time: isWorkingDay ? day.closing_time || '17:00' : null,
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      working_hours: workingHours.map((day) => ({
        day_of_week: day.day_of_week,
        is_working_day: day.is_working_day,
        opening_time: day.is_working_day ? day.opening_time : null,
        closing_time: day.is_working_day ? day.closing_time : null,
      })),
    };

    try {
      const response = await api.put<{
        success: boolean;
        message: string;
      }>(`/api/shops/${shopId}/working-hours`, payload);

      setSuccess(
        response.message || 'Working hours saved successfully.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save salon working hours.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="menu-management-section">
        <p>Loading working hours...</p>
      </section>
    );
  }

  return (
    <section className="menu-management-section service-management-section">
      <div className="shop-section-heading">
        <h3>Salon Working Hours</h3>
        <p>
          Configure the days and times customers can book appointments
          at {shopName}.
        </p>
      </div>

      <form className="shop-form" onSubmit={handleSubmit}>
        <div className="salon-working-hours-list">
          {workingHours.map((day) => {
            const dayName =
              DAYS.find((entry) => entry.day === day.day_of_week)?.name ||
              'Day';

            return (
              <div
                className="salon-working-day"
                key={day.day_of_week}
              >
                <div className="salon-working-day-toggle">
                  <label htmlFor={`working-day-${shopId}-${day.day_of_week}`}>
                    <strong>{dayName}</strong>
                  </label>

                  <input
                    id={`working-day-${shopId}-${day.day_of_week}`}
                    type="checkbox"
                    checked={day.is_working_day}
                    onChange={(event) =>
                      handleWorkingDayChange(day, event.target.checked)
                    }
                  />

                  <span>
                    {day.is_working_day ? 'Open' : 'Closed'}
                  </span>
                </div>

                {day.is_working_day && (
                  <div className="salon-working-day-times">
                    <label
                      htmlFor={`opening-${shopId}-${day.day_of_week}`}
                    >
                      Opens
                    </label>

                    <input
                      id={`opening-${shopId}-${day.day_of_week}`}
                      type="time"
                      value={day.opening_time || ''}
                      required
                      onChange={(event) =>
                        updateDay(day.day_of_week, {
                          opening_time: event.target.value,
                        })
                      }
                    />

                    <label
                      htmlFor={`closing-${shopId}-${day.day_of_week}`}
                    >
                      Closes
                    </label>

                    <input
                      id={`closing-${shopId}-${day.day_of_week}`}
                      type="time"
                      value={day.closing_time || ''}
                      required
                      onChange={(event) =>
                        updateDay(day.day_of_week, {
                          closing_time: event.target.value,
                        })
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {error && <p className="form-error">{error}</p>}
        {success && <p className="form-success">{success}</p>}

        <div className="shop-form-actions">
          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Working Hours'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default SalonWorkingHoursManager;
