
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import authRoutes from './routes/authRoutes';
import businessRoutes from './routes/businessRoutes';
import eventRoutes from './routes/eventRoutes';
import jobRoutes from './routes/jobRoutes';
import propertyRoutes from './routes/propertyRoutes';
import newsRoutes from './routes/newsRoutes';
import communityRoutes from './routes/communityRoutes';

import notFound from './middleware/notFound';
import errorHandler from './middleware/errorHandler';
import profileRoutes from './routes/profileRoutes';
import shopRoutes from './routes/shopRoutes';
import shoppingCartRoutes from './routes/shoppingCartRoutes';
import foodOrderRoutes from './routes/foodOrderRoutes';
import foodOwnerOrderRoutes from './routes/foodOwnerOrderRoutes';
import driverOrderRoutes from './routes/driverOrderRoutes';
import bookingRoutes from './routes/bookingRoutes';

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'Bethlehem Hub API running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/cart', shoppingCartRoutes);
app.use('/api/orders', foodOrderRoutes);
app.use('/api/food-owner/orders', foodOwnerOrderRoutes);
app.use('/api/driver/orders', driverOrderRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/businesses', businessRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/news', newsRoutes);
app.use('/api', communityRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
