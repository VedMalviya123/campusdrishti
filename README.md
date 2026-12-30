# CampusDrishti AI — Full-stack HBTU pilot

A starter full-stack application for the CampusDrishti campus-resource and accreditation platform.

## Included
- React + Vite frontend
- Node.js + Express REST API
- MongoDB / Mongoose data models
- JWT login and role-based access control
- Super-admin college registry and platform overview
- HBTU admin asset register, request workflow, evidence metadata and priority suggestions
- Student request submission and one-support-per-request behaviour
- Maintenance role for request status and asset condition updates
- Demo seed data

## Requirements
- Node.js 20 or newer
- MongoDB local instance or MongoDB Atlas database
- npm

## Run locally
1. Install Node.js and ensure MongoDB is running, or create a MongoDB Atlas cluster.
2. Copy `server/.env.example` to `server/.env`.
3. Set `MONGODB_URI` and replace `JWT_SECRET` with a long random secret.
4. From the project root run:
   ```bash
   npm install
   npm run install:all
   npm run seed
   npm run dev
   ```
5. Open `http://localhost:5173`.

## Demo accounts
All demo accounts use `ChangeMe!12345`:
- Super-admin: `superadmin@campusdrishti.demo`
- HBTU admin: `admin@hbtu.demo`
- Maintenance: `maintenance@hbtu.demo`
- Student: `student@hbtu.demo`

**Security:** Demo credentials are for local testing only. Change/remove them before deployment. Never commit `.env` files. Use HTTPS and a strong unique JWT secret in production.

## Environment
`server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/campusdrishti
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_ORIGIN=http://localhost:5173
```

Optional frontend variable `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

## Current limitations / next development tasks
- The priority endpoint is a transparent rule-based placeholder, not a trained AI model.
- Evidence currently stores document metadata only; secure file storage and upload scanning are not included.
- No email/OTP verification, password reset, audit log, backups, or production monitoring yet.
- The college admin creation endpoint exists at `POST /api/super/colleges/:id/admins`; a UI workflow is the next small addition.
- Student account provisioning, bulk import and department/semester management are not yet implemented.
- Add validation, pagination, automated tests and deployment configuration before a real campus rollout.
- Do not upload real student personal data until privacy notices, consent, access controls, retention policy and institutional approval are in place.
