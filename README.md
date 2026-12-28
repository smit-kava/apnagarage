# Apna Garage — Full-stack starter

Small-town Gujarati-first garage management PWA.

## Stack
- Frontend: React + Vite + TypeScript + MUI + React Router + TanStack Query
- Backend: Node.js + Express + TypeScript + PostgreSQL (`pg`)
- Validation: Zod
- API docs: Swagger UI at `/api-docs`
- PWA: `vite-plugin-pwa`

## Requirements
- Node.js 20+
- PostgreSQL 14+

## 1. Database
Create a database:
```sql
CREATE DATABASE apna_garage;
```
Run migrations in order:
```bash
psql -d apna_garage -f backend/database/migrations/001_initial_schema.sql
psql -d apna_garage -f backend/database/migrations/002_indexes_and_constraints.sql
psql -d apna_garage -f backend/database/seed/001_seed_apna_garage.sql
```
The seed creates the garage and three service types. It intentionally does not create an owner password. Create the first owner through the setup endpoint after starting the API.

## 2. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Edit `.env` with your PostgreSQL connection and a long random JWT secret.
API: `http://localhost:5000`
Swagger: `http://localhost:5000/api-docs`
Health: `http://localhost:5000/api/health`

First-time owner setup:
```http
POST /api/auth/setup-owner
Content-Type: application/json
{
  "garageId": 1,
  "fullName": "Garage Owner",
  "mobile": "9876543210",
  "password": "ChangeThisStrongPassword123!"
}
```
This endpoint is intended only for initial setup. Set `ALLOW_OWNER_SETUP=false` after creating the owner.

## 3. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`. The frontend expects the API at `http://localhost:5000/api`.

## Important
- Replace the example garage details with the real address and phone when known.
- The public booking form does not require an account. It collects a customer's contact details and creates a booking.
- Private customer history and invoices are not exposed publicly.
- This is a development starter, not a production deployment. Before launch add HTTPS, backups, rate limiting, monitoring, OTP verification for customer self-service, and review authentication/security settings.
- PWA offline support caches the app shell only. Do not cache private API responses.
