
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';

import ShopsPage from '../pages/ShopsPage';
import ShopDetailsPage from '../pages/ShopDetailsPage';
import BusinessesPage from '../pages/BusinessesPage';
import EventsPage from '../pages/EventsPage';
import JobsPage from '../pages/JobsPage';
import NewsPage from '../pages/NewsPage';
import PropertiesPage from '../pages/PropertiesPage';

import CheckoutPage from '../pages/CheckoutPage';
import OrderHistoryPage from '../pages/OrderHistoryPage';
import SalonBookingHistoryPage from '../pages/SalonBookingHistoryPage';
import FoodOwnerDashboard from '../pages/FoodOwnerDashboardPage';
import SalonOwnerDashboardPage from '../pages/SalonOwnerDashboardPage';
import DriverDashboardPage from '../pages/DriverDashboardPage';
import ShopManagementPage from '../pages/ShopManagementPage';
import ProfilePage from '../pages/ProfilePage';
import NotFoundPage from '../pages/NotFoundPage';

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <p>Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Public browsing pages */}
      <Route path="/shops" element={<ShopsPage />} />
      <Route path="/shops/:shop_id" element={<ShopDetailsPage />} />
      <Route path="/businesses" element={<BusinessesPage />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/jobs" element={<JobsPage />} />
      <Route path="/news" element={<NewsPage />} />
      <Route path="/properties" element={<PropertiesPage />} />

      {/* Customer pages */}
      <Route element={<ProtectedRoute allowedRoles={['Customer']} />}>
        <Route path="/checkout/:shop_id" element={<CheckoutPage />} />
        <Route path="/orders" element={<OrderHistoryPage />} />
        <Route
          path="/bookings"
          element={<SalonBookingHistoryPage />}
        />
      </Route>

      {/* Food Owner dashboard */}
      <Route element={<ProtectedRoute allowedRoles={['Food Owner']} />}>
        <Route path="/food-owner" element={<FoodOwnerDashboard />} />
      </Route>

      {/* Salon Owner dashboard */}
      <Route element={<ProtectedRoute allowedRoles={['Salon Owner']} />}>
        <Route path="/salon-owner" element={<SalonOwnerDashboardPage />} />
      </Route>

      {/* Shop management */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={['Admin', 'Food Owner', 'Salon Owner']}
          />
        }
      >
        <Route path="/shop-management" element={<ShopManagementPage />} />
      </Route>

      {/* Admin dashboard */}
      <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
        <Route path="/admin" element={<FoodOwnerDashboard />} />
      </Route>

      {/* Stylist access */}
      <Route element={<ProtectedRoute allowedRoles={['Stylist']} />}>
        <Route path="/stylist" element={<ShopManagementPage />} />
      </Route>

      {/* Driver dashboard */}
      <Route element={<ProtectedRoute allowedRoles={['Driver']} />}>
        <Route path="/driver" element={<DriverDashboardPage />} />
      </Route>

      {/* Profile */}
      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* Not found */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default AppRoutes;
