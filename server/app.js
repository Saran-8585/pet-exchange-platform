const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const path = require('path');
const errorHandler = require('./middleware/errorHandler.middleware');
const { globalLimiter } = require('./middleware/rateLimiter.middleware');

const app = express();

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  hsts: { maxAge: 31536000 },
  noSniff: true,
  xssFilter: true,
  frameguard: { action: 'deny' }
}));

const corsOrigin = process.env.NODE_ENV === 'production'
  ? process.env.CLIENT_URL
  : (origin, cb) => {
      if (!origin || /^https?:\/\/localhost(:\d+)?$/.test(origin)) {
        cb(null, true);
      } else {
        cb(new Error('Not allowed by CORS'));
      }
    };

app.use(cors({
  origin: corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(mongoSanitize());

app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const sanitize = (obj) => {
      if (typeof obj === 'string') {
        return obj.replace(/[<>]/g, '');
      }
      if (typeof obj === 'object' && obj !== null) {
        Object.keys(obj).forEach(key => {
          if (key === 'password' || key === 'currentPassword' || key === 'newPassword') return;
          obj[key] = sanitize(obj[key]);
        });
      }
      return obj;
    };
    req.body = sanitize(req.body);
  }
  next();
});

if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined', {
    stream: require('fs').createWriteStream(path.join(__dirname, 'logs', 'access.log'), { flags: 'a' })
  }));
} else {
  app.use(morgan('dev'));
}

app.use('/api', globalLimiter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: 'connected', uptime: process.uptime() });
});

app.get('/api/stats', async (req, res, next) => {
  try {
    const User = require('./models/User');
    const CareRequest = require('./models/CareRequest');
    const Review = require('./models/Review');

    const [totalUsers, openRequests, completedExchanges, totalReviews, uniqueCities] = await Promise.all([
      User.countDocuments({ isDeleted: false }),
      CareRequest.countDocuments({ status: 'Open' }),
      CareRequest.countDocuments({ status: 'Completed' }),
      Review.countDocuments({ isRemoved: false }),
      User.distinct('city', { city: { $ne: '', $exists: true }, isDeleted: false })
    ]);

    res.json({
      success: true, data: {
        users: { total: totalUsers },
        completedExchanges,
        requests: { open: openRequests },
        reviews: { total: totalReviews },
        cities: uniqueCities.length
      }
    });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/pets', require('./routes/pet.routes'));
app.use('/api/requests', require('./routes/request.routes'));
app.use('/api/offers', require('./routes/offer.routes'));
app.use('/api/reviews', require('./routes/review.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  maxAge: '7d',
  etag: true
}));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

app.use(errorHandler);

module.exports = app;
