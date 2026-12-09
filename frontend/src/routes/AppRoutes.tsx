
import { Routes, Route } from 'react-router-dom';

import MainLayout from '../components/layout/MainLayout';
import HomePage from '../pages/HomePage';
import BusinessesPage from '../pages/BusinessesPage';
import EventsPage from '../pages/EventsPage';
import JobsPage from '../pages/JobsPage';
import PropertiesPage from '../pages/PropertiesPage';
import NewsPage from '../pages/NewsPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import NotFoundPage from '../pages/NotFoundPage';

const AppRoutes = () => {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/businesses" element={<BusinessesPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/news" element={<NewsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
