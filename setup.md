# Pet Exchange Platform — Quick Setup

## Prerequisites

- Node.js 18+
- MongoDB 6+ (Docker or local)
- npm 9+

## 1. Install Dependencies

```bash
npm run install:all
```

## 2. Set Up MongoDB

**Option A: Docker (recommended)**

```bash
docker compose up -d
```

**Option B: Local MongoDB**

Ensure `mongod` is running on `localhost:27017`.

## 3. Configure Environment

```bash
cp .env.example server/.env
```

Default dev values work out of the box. Edit `server/.env` for custom settings.

## 4. Seed Database (Optional)

```bash
npm run seed
```

Creates sample data with these accounts:

| Role  | Email                     | Password   |
|-------|---------------------------|------------|
| Admin | admin@petexchange.com     | Admin@123  |
| Owner | ravi@petexchange.com      | User@123   |
| Owner | priya@petexchange.com     | User@123   |

## 5. Start Development Servers

```bash
npm run dev
```

| Service  | URL                          |
|----------|------------------------------|
| Backend  | http://localhost:5000        |
| Frontend | http://localhost:5173        |

## Additional Commands

| Command            | Description               |
|--------------------|---------------------------|
| `npm run dev:server` | Start backend only       |
| `npm run dev:client` | Start frontend only      |
| `npm run build`      | Build frontend for prod  |
| `npm run seed`       | Re-seed the database     |
