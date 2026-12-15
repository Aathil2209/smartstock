import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import connectDB from './db.js';
import productRoutes from './routes/productRoutes.js';
import saleRoutes from './routes/saleRoutes.js';
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import requireAuth from './middleware/requireAuth.js';

dotenv.config();
const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.get('/', (_req, res) => res.send('SmartStock Backend is Running!'));
app.get('/api/test', (_req, res) => res.json({ success: true, message: 'Frontend and Backend API connection working!' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', requireAuth, productRoutes);
app.use('/api/sales', requireAuth, saleRoutes);
app.use('/api/chat', requireAuth, chatRoutes);

const startServer = async () => {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || !process.env.ADMIN_EMAIL) {
    console.error('MONGODB_URI, JWT_SECRET and ADMIN_EMAIL must be set in server/.env');
    process.exit(1);
  }
  await connectDB();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
};
startServer();
