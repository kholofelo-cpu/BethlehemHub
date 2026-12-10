
import { Routes, Route } from 'react-router-dom';

import MainLayout from '../components/layout/MainLayout';
import ProtectedRoute from '../components/layout/common/ProtectedRoute';
import { useAuth } from '../context/AuthContext';

import HomePage from '../pages/HomePage';
import BusinessesPage from '../pages/BusinessesPage';
import EventsPage from '../pages/EventsPage';
import JobsPage from '../pages/JobsPage';
import PropertiesPage from '../pages/PropertiesPage';
import NewsPage from '../pages/NewsPage';
import ShopsPage from '../pages/ShopsPage';
import ShopDetailsPage from '../pages/ShopDetailsPage';
import CheckoutPage from '../pages/CheckoutPage';
import OrderHistoryPage from '../pages/OrderHistoryPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import ProfilePage from '../pages/ProfilePage';
import ShopManagementPage from '../pages/ShopManagementPage';
import NotFoundPage from '../pages/NotFoundPage';

const RoleDashboardPage = () => {
  const { user } = useAuth();

  return (
    <main className="auth-page">
      <h1>Welcome, {user?.name}</h1>
      <p>Your BethlehemHub {user?.role} dashboard.</p>
      <p>You are successfully logged in.</p>
    </main>
  );
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* Public pages */}
        <Route path="/" element={<HomePage />} />
        <Route path="/shops" element={<ShopsPage />} />
        <Route path="/shops/:shop_id" element={<ShopDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Password recovery pages */}
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Community and profile pages - login required */}
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/businesses" element={<BusinessesPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/properties" element={<PropertiesPage />} />
          <Route path="/news" element={<NewsPage />} />
        </Route>

        {/* Shop management - Admins and shop owners */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={['Admin', 'Food Owner', 'Salon Owner']}
            />
          }
        >
          <Route
            path="/shop-management"
            element={<ShopManagementPage />}
          />
        </Route>

        {/* Admin dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
          <Route path="/admin" element={<RoleDashboardPage />} />
        </Route>

        {/* Food Owner dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['Food Owner']} />}>
          <Route path="/food-owner" element={<RoleDashboardPage />} />
        </Route>

        {/* Salon Owner dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['Salon Owner']} />}>
          <Route path="/salon-owner" element={<RoleDashboardPage />} />
        </Route>

        {/* Driver dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['Driver']} />}>
          <Route path="/driver" element={<RoleDashboardPage />} />
        </Route>

        {/* Stylist dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['Stylist']} />}>
          <Route path="/stylist" element={<RoleDashboardPage />} />
        </Route>

        {/* Customer pages */}
        <Route element={<ProtectedRoute allowedRoles={['Customer']} />}>
          <Route path="/customer" element={<RoleDashboardPage />} />
          <Route path="/checkout/:shop_id" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrderHistoryPage />} />
        </Route>

        {/* Not found */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
