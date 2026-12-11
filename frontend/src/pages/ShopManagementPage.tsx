
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';

import PageHeader from '../components/layout/common/PageHeader';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface Shop {
  shop_id: string;
  owner_id: string;
  shop_name: string;
  shop_type: 'FOOD' | 'SALON';
  location: string;
  address: string;
  phone: string | null;
  opening_hours: string | null;
  is_active: boolean;
  owner_name?: string;
  owner_email?: string;
}

interface ShopsResponse {
  success: boolean;
  shops: Shop[];
}

interface ShopResponse {
  success: boolean;
  message: string;
  shop: Shop;
}

interface MenuItem {
  item_id: string;
  shop_id: string;
  name: string;
  description: string | null;
  price: string | number;
  image_url: string | null;
  is_available: boolean;
  created_at?: string;
}

interface MenuItemsResponse {
  success: boolean;
  menu_items: MenuItem[];
}

interface MenuItemResponse {
  success: boolean;
  message?: string;
  menu_item: MenuItem;
}

interface MenuItemFormData {
  name: string;
  description: string;
  price: string;
  image_url: string;
}

interface Service {
  service_id: string;
  shop_id: string;
  name: string;
  category: string;
  description: string | null;
  price: string | number;
  duration_minutes: number;
  is_available: boolean;
  created_at?: string;
}

interface ServicesResponse {
  success: boolean;
  services: Service[];
}

interface ServiceResponse {
  success: boolean;
  message?: string;
  service: Service;
}

interface ServiceFormData {
  name: string;
  category: string;
  description: string;
  price: string;
  duration_minutes: string;
}

interface WorkingDay {
  working_hours_id?: string;
  shop_id?: string;
  day_of_week: number;
  is_working_day: boolean;
  opening_time: string | null;
  closing_time: string | null;
}

interface WorkingHoursResponse {
  success: boolean;
  data: WorkingDay[];
}

interface WorkingHoursUpdateResponse {
  success: boolean;
  message: string;
}

const emptyForm = {
  shop_name: '',
  location: 'Bethlehem',
  address: '',
  phone: '',
  opening_hours: '',
};

const emptyMenuForm: MenuItemFormData = {
  name: '',
  description: '',
  price: '',
  image_url: '',
};

const emptyServiceForm: ServiceFormData = {
  name: '',
  category: '',
  description: '',
  price: '',
  duration_minutes: '',
};

const DAYS = [
  { day: 1, name: 'Monday' },
  { day: 2, name: 'Tuesday' },
  { day: 3, name: 'Wednesday' },
  { day: 4, name: 'Thursday' },
  { day: 5, name: 'Friday' },
  { day: 6, name: 'Saturday' },
  { day: 7, name: 'Sunday' },
];

const createDefaultWorkingHours = (): WorkingDay[] =>
  DAYS.map(({ day }) => ({
    day_of_week: day,
    is_working_day: false,
    opening_time: '08:00',
    closing_time: '17:00',
  }));

const getShopCategoryLabel = (shopType: Shop['shop_type']): string => {
  return shopType === 'FOOD' ? 'Food' : 'Hair Salon + Nails';
};

/* =========================================
   FOOD MENU MANAGEMENT
========================================= */

interface MenuManagerProps {
  shopId: string;
  shopName: string;
}

const MenuManager = ({ shopId, shopName }: MenuManagerProps) => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [formData, setFormData] =
    useState<MenuItemFormData>(emptyMenuForm);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingAvailability, setUpdatingAvailability] =
    useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadMenuItems = async () => {
    try {
      const response = await api.get<MenuItemsResponse>(
        `/api/shops/${shopId}/menu-items`
      );

      setMenuItems(response.menu_items || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load menu items.'
      );
    }
  };

  useEffect(() => {
    let active = true;

    const fetchMenuItems = async () => {
      try {
        const response = await api.get<MenuItemsResponse>(
          `/api/shops/${shopId}/menu-items`
        );

        if (active) {
          setMenuItems(response.menu_items || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load menu items.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchMenuItems();

    return () => {
      active = false;
    };
  }, [shopId]);

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
    setSuccess('');
  };

  const resetForm = () => {
    setFormData(emptyMenuForm);
    setEditingItemId(null);
  };

  const handleEdit = (item: MenuItem) => {
    setFormData({
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      image_url: item.image_url || '',
    });

    setEditingItemId(item.item_id);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim() || null,
      price: Number(formData.price),
      image_url: formData.image_url.trim() || null,
    };

    try {
      if (editingItemId) {
        const response = await api.put<MenuItemResponse>(
          `/api/shops/${shopId}/menu-items/${editingItemId}`,
          payload
        );

        setSuccess(response.message || 'Menu item updated successfully.');
      } else {
        const response = await api.post<MenuItemResponse>(
          `/api/shops/${shopId}/menu-items`,
          payload
        );

        setSuccess(response.message || 'Menu item added successfully.');
      }

      resetForm();
      await loadMenuItems();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save menu item.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvailabilityChange = async (item: MenuItem) => {
    setUpdatingAvailability(item.item_id);
    setError('');
    setSuccess('');

    try {
      const response = await api.patch<MenuItemResponse>(
        `/api/shops/${shopId}/menu-items/${item.item_id}/availability`,
        { is_available: !item.is_available }
      );

      setSuccess(
        response.message ||
          `Menu item ${item.is_available ? 'unavailable' : 'available'} successfully.`
      );

      await loadMenuItems();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update menu item availability.'
      );
    } finally {
      setUpdatingAvailability(null);
    }
  };

  return (
    <section className="menu-management-section">
      <div className="shop-section-heading">
        <h3>Menu Management</h3>
        <p>
          Add, update and manage the availability of items sold at {shopName}.
        </p>
      </div>

      <form className="shop-form menu-item-form" onSubmit={handleSubmit}>
        <h4>{editingItemId ? 'Update Menu Item' : 'Add Menu Item'}</h4>

        <label htmlFor={`menu-name-${shopId}`}>Item Name</label>
        <input
          id={`menu-name-${shopId}`}
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g. Beef Burger"
          required
        />

        <label htmlFor={`menu-description-${shopId}`}>Description</label>
        <textarea
          id={`menu-description-${shopId}`}
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Describe the menu item"
          rows={3}
        />

        <label htmlFor={`menu-price-${shopId}`}>Price (R)</label>
        <input
          id={`menu-price-${shopId}`}
          name="price"
          type="number"
          min="0"
          step="0.01"
          value={formData.price}
          onChange={handleChange}
          placeholder="e.g. 85.00"
          required
        />

        <label htmlFor={`menu-image-${shopId}`}>Image URL (Optional)</label>
        <input
          id={`menu-image-${shopId}`}
          name="image_url"
          type="url"
          value={formData.image_url}
          onChange={handleChange}
          placeholder="https://example.com/image.jpg"
        />

        <div className="shop-form-actions">
          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingItemId
                ? 'Save Menu Item'
                : 'Add Menu Item'}
          </button>

          {editingItemId && (
            <button
              type="button"
              className="shop-cancel-button"
              onClick={resetForm}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {error && <p className="form-error">{error}</p>}
      {success && <p className="form-success">{success}</p>}

      <div className="menu-items-list">
        <div className="shop-section-heading">
          <h4>Current Menu Items</h4>
          <p>
            {menuItems.length} {menuItems.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        {loading ? (
          <p>Loading menu items...</p>
        ) : menuItems.length === 0 ? (
          <p>No menu items have been added yet.</p>
        ) : (
          <div className="shop-grid">
            {menuItems.map((item) => (
              <article className="shop-card menu-item-card" key={item.item_id}>
                <div className="shop-card-heading">
                  <div>
                    <h4>{item.name}</h4>
                    <span className="shop-type">
                      R{Number(item.price).toFixed(2)}
                    </span>
                  </div>

                  <span
                    className={
                      item.is_available
                        ? 'shop-status active'
                        : 'shop-status inactive'
                    }
                  >
                    {item.is_available ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                <p>{item.description || 'No description provided.'}</p>

                {item.image_url && (
                  <p>
                    <a href={item.image_url} target="_blank" rel="noreferrer">
                      View item image
                    </a>
                  </p>
                )}

                <div className="shop-card-actions">
                  <button type="button" onClick={() => handleEdit(item)}>
                    Edit Item
                  </button>

                  <button
                    type="button"
                    className="shop-status-button"
                    disabled={updatingAvailability === item.item_id}
                    onClick={() => void handleAvailabilityChange(item)}
                  >
                    {updatingAvailability === item.item_id
                      ? 'Updating...'
                      : item.is_available
                        ? 'Mark Unavailable'
                        : 'Make Available'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

/* =========================================
   SALON SERVICE MANAGEMENT
========================================= */

interface ServiceManagerProps {
  shopId: string;
  shopName: string;
}

const ServiceManager = ({ shopId, shopName }: ServiceManagerProps) => {
  const [services, setServices] = useState<Service[]>([]);
  const [formData, setFormData] =
    useState<ServiceFormData>(emptyServiceForm);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingAvailability, setUpdatingAvailability] =
    useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadServices = async () => {
    try {
      const response = await api.get<ServicesResponse>(
        `/api/shops/${shopId}/services`
      );

      setServices(response.services || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load salon services.'
      );
    }
  };

  useEffect(() => {
    let active = true;

    const fetchServices = async () => {
      try {
        const response = await api.get<ServicesResponse>(
          `/api/shops/${shopId}/services`
        );

        if (active) {
          setServices(response.services || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load salon services.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchServices();

    return () => {
      active = false;
    };
  }, [shopId]);

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
    setSuccess('');
  };

  const resetForm = () => {
    setFormData(emptyServiceForm);
    setEditingServiceId(null);
  };

  const handleEdit = (service: Service) => {
    setFormData({
      name: service.name,
      category: service.category,
      description: service.description || '',
      price: String(service.price),
      duration_minutes: String(service.duration_minutes),
    });

    setEditingServiceId(service.service_id);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      name: formData.name.trim(),
      category: formData.category.trim(),
      description: formData.description.trim() || null,
      price: Number(formData.price),
      duration_minutes: Number(formData.duration_minutes),
    };

    try {
      if (editingServiceId) {
        const response = await api.put<ServiceResponse>(
          `/api/shops/${shopId}/services/${editingServiceId}`,
          payload
        );

        setSuccess(response.message || 'Service updated successfully.');
      } else {
        const response = await api.post<ServiceResponse>(
          `/api/shops/${shopId}/services`,
          payload
        );

        setSuccess(response.message || 'Service created successfully.');
      }

      resetForm();
      await loadServices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save salon service.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvailabilityChange = async (service: Service) => {
    setUpdatingAvailability(service.service_id);
    setError('');
    setSuccess('');

    try {
      const response = await api.patch<ServiceResponse>(
        `/api/shops/${shopId}/services/${service.service_id}/availability`,
        { is_available: !service.is_available }
      );

      setSuccess(
        response.message ||
          `Service marked as ${service.is_available ? 'unavailable' : 'available'}.`
      );

      await loadServices();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update service availability.'
      );
    } finally {
      setUpdatingAvailability(null);
    }
  };

  return (
    <section className="menu-management-section service-management-section">
      <div className="shop-section-heading">
        <h3>Service Management</h3>
        <p>
          Add, edit and manage the services offered by {shopName}.
        </p>
      </div>

      <form className="shop-form service-form" onSubmit={handleSubmit}>
        <h4>
          {editingServiceId ? 'Update Service' : 'Add Salon Service'}
        </h4>

        <label htmlFor={`service-name-${shopId}`}>Service Name</label>
        <input
          id={`service-name-${shopId}`}
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g. Knotless Braids"
          required
        />

        <label htmlFor={`service-category-${shopId}`}>Category</label>
        <input
          id={`service-category-${shopId}`}
          name="category"
          value={formData.category}
          onChange={handleChange}
          placeholder="e.g. Hair, Nails, Treatment"
          required
        />

        <label htmlFor={`service-description-${shopId}`}>Description</label>
        <textarea
          id={`service-description-${shopId}`}
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Describe what the service includes"
          rows={3}
        />

        <label htmlFor={`service-price-${shopId}`}>Price (R)</label>
        <input
          id={`service-price-${shopId}`}
          name="price"
          type="number"
          min="0"
          step="0.01"
          value={formData.price}
          onChange={handleChange}
          placeholder="e.g. 250.00"
          required
        />

        <label htmlFor={`service-duration-${shopId}`}>
          Duration (minutes)
        </label>
        <input
          id={`service-duration-${shopId}`}
          name="duration_minutes"
          type="number"
          min="1"
          step="1"
          value={formData.duration_minutes}
          onChange={handleChange}
          placeholder="e.g. 90"
          required
        />

        <div className="shop-form-actions">
          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingServiceId
                ? 'Save Service'
                : 'Add Service'}
          </button>

          {editingServiceId && (
            <button
              type="button"
              className="shop-cancel-button"
              onClick={resetForm}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {error && <p className="form-error">{error}</p>}
      {success && <p className="form-success">{success}</p>}

      <div className="menu-items-list">
        <div className="shop-section-heading">
          <h4>Current Services</h4>
          <p>
            {services.length} {services.length === 1 ? 'service' : 'services'}
          </p>
        </div>

        {loading ? (
          <p>Loading services...</p>
        ) : services.length === 0 ? (
          <p>No services have been added yet.</p>
        ) : (
          <div className="shop-grid">
            {services.map((service) => (
              <article
                className="shop-card menu-item-card"
                key={service.service_id}
              >
                <div className="shop-card-heading">
                  <div>
                    <h4>{service.name}</h4>
                    <span className="shop-type">{service.category}</span>
                  </div>

                  <span
                    className={
                      service.is_available
                        ? 'shop-status active'
                        : 'shop-status inactive'
                    }
                  >
                    {service.is_available ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                <p>
                  {service.description || 'No description provided.'}
                </p>
                <p>
                  <strong>Price:</strong> R
                  {Number(service.price).toFixed(2)}
                </p>
                <p>
                  <strong>Duration:</strong> {service.duration_minutes} minutes
                </p>

                <div className="shop-card-actions">
                  <button
                    type="button"
                    onClick={() => handleEdit(service)}
                  >
                    Edit Service
                  </button>

                  <button
                    type="button"
                    className="shop-status-button"
                    disabled={updatingAvailability === service.service_id}
                    onClick={() => void handleAvailabilityChange(service)}
                  >
                    {updatingAvailability === service.service_id
                      ? 'Updating...'
                      : service.is_available
                        ? 'Mark Unavailable'
                        : 'Make Available'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

/* =========================================
   SALON WORKING HOURS MANAGEMENT
========================================= */

interface WorkingHoursManagerProps {
  shopId: string;
  shopName: string;
}

const WorkingHoursManager = ({
  shopId,
  shopName,
}: WorkingHoursManagerProps) => {
  const [workingHours, setWorkingHours] = useState<WorkingDay[]>(
    createDefaultWorkingHours
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const fetchWorkingHours = async () => {
      try {
        const response = await api.get<WorkingHoursResponse>(
          `/api/shops/${shopId}/working-hours`
        );

        if (!active) return;

        const savedHours = response.data || [];
        const defaults = createDefaultWorkingHours();

        setWorkingHours(
          DAYS.map(({ day }) => {
            const savedDay = savedHours.find(
              (entry) => entry.day_of_week === day
            );

            if (!savedDay) {
              return defaults[day - 1];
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

    void fetchWorkingHours();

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
      opening_time: isWorkingDay
        ? day.opening_time || '08:00'
        : null,
      closing_time: isWorkingDay
        ? day.closing_time || '17:00'
        : null,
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
      const response =
        await api.put<WorkingHoursUpdateResponse>(
          `/api/shops/${shopId}/working-hours`,
          payload
        );

      setSuccess(
        response.message || 'Salon working hours updated successfully.'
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
                  <label
                    htmlFor={`working-day-${shopId}-${day.day_of_week}`}
                  >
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

/* =========================================
   SHOP MANAGEMENT PAGE
========================================= */

const ShopManagementPage = () => {
  const { user } = useAuth();

  const isAdmin = user?.role === 'Admin';
  const isFoodOwner = user?.role === 'Food Owner';
  const isSalonOwner = user?.role === 'Salon Owner';
  const shopType = isFoodOwner ? 'FOOD' : 'SALON';

  const [shops, setShops] = useState<Shop[]>([]);
  const [formData, setFormData] = useState(emptyForm);
  const [editingShopId, setEditingShopId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const fetchShops = async () => {
      try {
        const response = await api.get<ShopsResponse>('/api/shops');

        if (active) {
          setShops(response.shops || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load shops.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchShops();

    return () => {
      active = false;
    };
  }, []);

  const loadShops = async () => {
    try {
      const response = await api.get<ShopsResponse>('/api/shops');
      setShops(response.shops || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load shops.'
      );
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
    setSuccess('');
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingShopId(null);
  };

  const handleEdit = (shop: Shop) => {
    setFormData({
      shop_name: shop.shop_name,
      location: shop.location || 'Bethlehem',
      address: shop.address,
      phone: shop.phone || '',
      opening_hours: shop.opening_hours || '',
    });

    setEditingShopId(shop.shop_id);
    setError('');
    setSuccess('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingShopId) {
        const response = await api.put<ShopResponse>(
          `/api/shops/${editingShopId}`,
          formData
        );

        setSuccess(response.message);
      } else {
        const response = await api.post<ShopResponse>(
          '/api/shops',
          {
            ...formData,
            shop_type: shopType,
          }
        );

        setSuccess(response.message);
      }

      resetForm();
      await loadShops();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save shop details.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (shop: Shop) => {
    setError('');
    setSuccess('');

    try {
      const response = await api.patch<ShopResponse>(
        `/api/shops/${shop.shop_id}/status`,
        { is_active: !shop.is_active }
      );

      setSuccess(response.message);
      await loadShops();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update shop status.'
      );
    }
  };

  if (loading) {
    return (
      <main className="auth-page shop-management-page">
        <p>Loading shops...</p>
      </main>
    );
  }

  return (
    <main className="auth-page shop-management-page">
      <PageHeader
        title="Shop Management"
        description={
          isAdmin
            ? 'View and manage registered Food and Hair Salon + Nails businesses.'
            : 'Register and manage your shop information.'
        }
      />

      {!isAdmin && (
        <form className="shop-form" onSubmit={handleSubmit}>
          <div className="shop-section-heading">
            <h2>
              {editingShopId ? 'Update Your Shop' : 'Register Your Shop'}
            </h2>
            <p>
              {editingShopId
                ? 'Update your shop information below.'
                : `Register your ${getShopCategoryLabel(shopType)} business on BethlehemHub.`}
            </p>
          </div>

          <label htmlFor="shop_name">Shop Name</label>
          <input
            id="shop_name"
            name="shop_name"
            value={formData.shop_name}
            onChange={handleChange}
            required
          />

          <label htmlFor="location">Town / Location</label>
          <input
            id="location"
            name="location"
            value={formData.location}
            onChange={handleChange}
            required
          />

          <label htmlFor="address">Street Address</label>
          <input
            id="address"
            name="address"
            value={formData.address}
            onChange={handleChange}
            required
          />

          <label htmlFor="phone">Contact Number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
          />

          <label htmlFor="opening_hours">Opening Hours</label>
          <input
            id="opening_hours"
            name="opening_hours"
            value={formData.opening_hours}
            onChange={handleChange}
            placeholder="e.g. Monday - Saturday, 08:00 - 17:00"
          />

          <div className="shop-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingShopId
                  ? 'Save Changes'
                  : 'Register Shop'}
            </button>

            {editingShopId && (
              <button
                type="button"
                className="shop-cancel-button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {error && <p className="form-error">{error}</p>}
      {success && <p className="form-success">{success}</p>}

      <section className="shop-list-section">
        <div className="shop-section-heading">
          <h2>{isAdmin ? 'All Registered Shops' : 'Your Shops'}</h2>
          <p>
            {shops.length} {shops.length === 1 ? 'shop' : 'shops'} found
          </p>
        </div>

        {shops.length === 0 ? (
          <p>No shops have been registered yet.</p>
        ) : (
          <div className="shop-grid">
            {shops.map((shop) => (
              <article className="shop-card" key={shop.shop_id}>
                <div className="shop-card-heading">
                  <div>
                    <h3>{shop.shop_name}</h3>
                    <span className="shop-type">
                      {getShopCategoryLabel(shop.shop_type)}
                    </span>
                  </div>

                  <span
                    className={
                      shop.is_active
                        ? 'shop-status active'
                        : 'shop-status inactive'
                    }
                  >
                    {shop.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <p>
                  <strong>Location:</strong> {shop.location}
                </p>
                <p>
                  <strong>Address:</strong> {shop.address}
                </p>
                <p>
                  <strong>Phone:</strong> {shop.phone || 'Not provided'}
                </p>
                <p>
                  <strong>Opening Hours:</strong>{' '}
                  {shop.opening_hours || 'Not provided'}
                </p>

                {isAdmin && (
                  <p>
                    <strong>Owner:</strong>{' '}
                    {shop.owner_name || shop.owner_email || shop.owner_id}
                  </p>
                )}

                <div className="shop-card-actions">
                  {!isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleEdit(shop)}
                    >
                      Edit Shop
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      className="shop-status-button"
                      onClick={() => void handleStatusChange(shop)}
                    >
                      {shop.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>

                {isFoodOwner && shop.shop_type === 'FOOD' && (
                  <MenuManager
                    shopId={shop.shop_id}
                    shopName={shop.shop_name}
                  />
                )}

                {isSalonOwner && shop.shop_type === 'SALON' && (
                  <>
                    <ServiceManager
                      shopId={shop.shop_id}
                      shopName={shop.shop_name}
                    />

                    <WorkingHoursManager
                      shopId={shop.shop_id}
                      shopName={shop.shop_name}
                    />
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default ShopManagementPage;
