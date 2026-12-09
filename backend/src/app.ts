
import express from 'express';
import cors from 'cors';

import authRoutes from './routes/authRoutes';
import businessRoutes from './routes/businessRoutes';
import eventRoutes from './routes/eventRoutes';
import jobRoutes from './routes/jobRoutes';
import propertyRoutes from './routes/propertyRoutes';
import newsRoutes from './routes/newsRoutes';
import communityRoutes from './routes/communityRoutes';

import notFound from './middleware/notFound';
import errorHandler from './middleware/errorHandler';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'Bethlehem Hub API running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/businesses', businessRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/news', newsRoutes);
app.use('/api', communityRoutes);

// These must come after all API routes.
app.use(notFound);
app.use(errorHandler);

export default app;
