# Students API

A REST API for managing student records, built with **Express 5** and **MongoDB (Mongoose)**, with **JWT authentication** and **role-based access control**.

## Features
- Register and log in with hashed passwords (bcrypt) and a strong-password policy
- Short-lived JWTs (5 minutes) sent as `Authorization: Bearer <token>`
- Two roles: `USER` can read students, `ADMIN` can also create, update and delete
- New accounts are always `USER`; the role can't be set from the request
- Schema validation (names, emails), invalid-ID and duplicate-email handling
- Pagination on the student list (`?limit=10&page=2`)
- Centralised error handling with consistent JSON responses
- Integration tests with Jest and Supertest (models mocked, no database needed)

## Endpoints

| Method | Path | Access |
|---|---|---|
| POST | `/api/user/auth/register` | Public |
| POST | `/api/user/auth/login` | Public |
| GET | `/api/student` | USER, ADMIN |
| GET | `/api/student/:studentId` | USER, ADMIN |
| POST | `/api/student` | ADMIN |
| PATCH | `/api/student/:studentId` | ADMIN |
| DELETE | `/api/student/:studentId` | ADMIN |

## Run locally
```bash
npm install
cp .env.example .env   # then set MONGO_URL and JWT_SECRET_KEY
npm run dev
```

## Tests
```bash
npm test
```

## Project structure
```
app.js          Express app (routes + error handlers)
index.js        Connects to MongoDB and starts the server
controllers/    Request handlers
middleware/     Auth (verifyToken, allowedTo), validation, async wrapper
models/         Mongoose schemas
routes/         Route definitions
tests/          Jest + Supertest tests
```
