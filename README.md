# Pet Care Exchange Platform

A community platform where pet owners swap pet-sitting, dog-walking, grooming, and care favors with verified neighbors. Trust is built through reviews, badges, and a verified neighbor system.

## Features

### For Pet Owners
- Register with email verification, create pet profiles (up to 5 active pets)
- Post care requests with date ranges, care types, and urgency
- Browse open requests from neighbors with full filtering and search
- Offer help on others' requests with a message explaining suitability
- Accept/decline offers on your requests — atomic transactions
- Complete exchanges and leave reviews for both parties
- Build trust score (0-100) through completed exchanges and 5-star reviews
- Earn badges for milestones (First Exchange, 5 Exchanges, Top Rated, Super Host)
- Receive in-app notifications for all platform events
- View and manage all requests and offers from a consolidated dashboard

### For Admins
- Full analytics dashboard with user/pet/request/review stats
- User management: suspend, unsuspend, verify as neighbor, delete
- Request moderation: remove inappropriate requests
- Review moderation: remove fake or inappropriate reviews

### Security Features
- JWT access + refresh token pattern with rotation and revocation
- Access token stored in memory (not localStorage) — immune to XSS
- Refresh token in httpOnly, sameSite=strict, secure cookie — immune to XSS
- Silent token refresh via axios interceptor — transparent to users
- bcryptjs password hashing (12 rounds)
- Account lockout after 5 failed login attempts (15 min)
- Email verification required before first login
- Rate limiting: global (100/15min), auth (10/15min), heavy (20/hour)
- Helmet security headers (CSP, HSTS, XSS filter, frameguard, noSniff)
- Express Mongo Sanitize (prevents NoSQL injection)
- XSS cleaning on all input
- express-validator on every route with field-level rules
- Sharp image compression (resize to 800px, quality 80%, WebP format)
- Multer file upload with strict MIME type and size limits (2MB)
- Soft deletes with PII anonymisation everywhere
- Winston logging: error.log + combined.log, no plaintext passwords
- CORS whitelisted to frontend origin only, credentials enabled

## Prerequisites

- Node.js 18+
- MongoDB 6+ (Docker or local)
- npm 9+

## Quick Start

### 1. Clone and install

```bash
cd pet-exchange
npm run install:all
```

### 2. Set up MongoDB

**Option A: Docker (recommended)**
```bash
docker compose up -d
```

**Option B: Local MongoDB**
Ensure `mongod` is running on `localhost:27017`.

### 3. Configure environment variables

```bash
cp .env.example server/.env
# Edit server/.env as needed (dev defaults work out of the box)
```

### 4. Seed the database

```bash
npm run seed
```

This creates sample data including:
- 1 admin + 15 pet owners
- 25 pet profiles
- 30 care requests
- 50 offers
- 20 completed exchanges with reviews
- 15 notifications

### 5. Start the application

```bash
npm run dev
```

This starts both:
- Backend: http://localhost:5000
- Frontend: http://localhost:5173

## Seed Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@petexchange.com | Admin@123 |
| Owner 1 | ravi@petexchange.com | User@123 |
| Owner 2 | priya@petexchange.com | User@123 |

## Project Structure

```
pet-exchange/
├── client/                    # React (Vite) frontend
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   │   ├── common/        # Button, Input, Modal, Toast, etc.
│   │   │   └── layout/        # Navbar, Footer, PageWrapper
│   │   ├── pages/             # Full page components
│   │   ├── context/           # AuthContext, ToastContext
│   │   ├── hooks/             # useAuth, useFetch, useForm, etc.
│   │   ├── services/          # Axios API service layer
│   │   ├── styles/            # CSS design system
│   │   └── utils/             # Constants, helpers, validators
│   └── vite.config.js
├── server/                    # Express.js backend
│   ├── config/                # DB, email, constants
│   ├── controllers/           # Route handlers (7 resources)
│   ├── middleware/             # Auth, validation, upload, rate limit, error
│   ├── models/                # Mongoose schemas (7 models)
│   ├── routes/                # Express routers (8 route files)
│   ├── utils/                 # ApiError, ApiResponse, tokens, logger, email
│   ├── validations/           # express-validator schemas
│   ├── seed/                  # Database seeder
│   └── uploads/               # Profile + pet photos (git-ignored)
├── docker-compose.yml
├── package.json               # Monorepo root scripts
└── README.md
```

## API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /register | Create account + send verification email |
| POST | /login | Login with email/password |
| POST | /logout | Logout (revoke refresh token) |
| POST | /refresh-token | Get new access token via httpOnly cookie |
| GET | /verify-email?token= | Verify email address |
| POST | /resend-verification | Resend verification email |
| POST | /forgot-password | Send OTP to email |
| POST | /reset-password | Reset password with OTP |
| POST | /change-password | Change password (authenticated) |

### Users (`/api/users`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /me | Get own profile |
| PUT | /me | Update profile |
| PATCH | /me/photo | Upload profile photo |
| DELETE | /me | Delete account (soft) |
| GET | /:id | Get public profile |
| GET | /:id/reviews | Get user reviews (paginated) |
| GET | /:id/pets | Get user's active pets |

### Pets (`/api/pets`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | / | Create pet profile |
| GET | /my | Get own pets |
| GET | /:id | Get pet by ID |
| PUT | /:id | Update pet |
| DELETE | /:id | Soft-delete pet |
| POST | /:id/photos | Upload pet photos (max 4) |

### Requests (`/api/requests`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | / | Create care request |
| GET | / | List requests (filter, sort, paginate) |
| GET | /my | Get own requests |
| GET | /:id | Get request detail (increments views) |
| PUT | /:id | Update request |
| PATCH | /:id/cancel | Cancel request |
| PATCH | /:id/complete | Mark exchange complete (atomic) |

### Offers (`/api/offers`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | / | Submit care offer |
| GET | /request/:requestId | Get offers for a request (poster only) |
| GET | /my | Get own offers |
| PATCH | /:id/accept | Accept offer (atomic transaction) |
| PATCH | /:id/decline | Decline offer |
| PATCH | /:id/withdraw | Withdraw own offer |

### Reviews (`/api/reviews`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | / | Submit review (not editable) |
| GET | /user/:userId | Get user reviews |
| GET | /exchange/:exchangeId | Get exchange reviews |

### Notifications (`/api/notifications`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | / | List notifications (paginated) |
| GET | /unread-count | Get unread count |
| PATCH | /:id/read | Mark as read |
| PATCH | /read-all | Mark all as read |
| DELETE | /:id | Soft-delete notification |

### Admin (`/api/admin`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /stats | Platform analytics |
| GET | /users | List all users |
| GET | /users/:id | Full user details |
| PATCH | /users/:id/suspend | Suspend user |
| PATCH | /users/:id/unsuspend | Unsuspend user |
| PATCH | /users/:id/verify-neighbor | Verify as neighbor |
| DELETE | /users/:id | Delete user |
| GET | /requests | List all requests |
| PATCH | /requests/:id/remove | Remove request |
| GET | /reviews | List all reviews |
| PATCH | /reviews/:id/remove | Remove review |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Server health check |

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, React Router 6, Axios |
| Styling | Plain CSS with CSS variables (no Tailwind) |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose ODM |
| Auth | JWT (access + refresh tokens), bcryptjs |
| Email | Nodemailer + Ethereal (dev) / Gmail SMTP (prod) |
| File Upload | Multer + Sharp (image compression pipeline) |
| Security | Helmet, CORS, Rate Limiting, Mongo Sanitize, XSS Clean |
| Validation | express-validator (field-level rules) |
| Logging | Morgan (HTTP) + Winston (app-level, file-based) |
| Transactions | MongoDB sessions for atomic multi-step operations |

## Known Limitations

- No real-time WebSocket notifications (polling every 60s for unread count)
- No SMS verification (email-only)
- No push notifications (PWA support future)
- No chat/messaging system between users
- No advanced search (text index limited to description + whatIOffer)
- Photo deletion not supported (only replacement)
- No CI/CD pipeline configured
- No automated tests included (manual verification required)

## Future Improvements

- Real-time chat between matched parties
- Recurring request scheduling
- Emergency broadcast system (notify all nearby neighbors)
- Mobile iOS/Android app (React Native)
- Payment integration for paid services (optional)
- Video call verification for trust
- Machine learning for trust score optimisation
- Multi-language support (Hindi, Tamil, etc.)
