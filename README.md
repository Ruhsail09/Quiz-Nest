# QuizNest — Online Quiz & Assignment Portal

A full-stack Web Engineering CCP project based on the supplied proposal. Stack: React 18 + Vite, Node.js + Express, Prisma ORM, PostgreSQL, JWT/bcrypt, Swagger and Docker Compose.

## Features included
- Student registration and login; JWT-protected API; role checks for Admin, Teacher and Student.
- Teacher/Admin course creation and course listing; student enrolment.
- Scheduled quizzes with MCQ / True-False questions, single attempt per student and server-side automatic grading.
- Assignment creation, student text submissions and teacher grading endpoints.
- Admin user listing and activate/deactivate/role update endpoint.
- Prisma relational schema with 10 models, constraints and relations.
- Swagger UI at `/api-docs`; Docker Compose local environment.

## Fastest way to run (Docker Desktop)
1. Install Docker Desktop and start it.
2. Extract this folder and open a terminal in the `quiznest` folder (where `docker-compose.yml` is located).
3. Run:
   ```bash
   docker compose up --build
   ```
4. Open `http://localhost:5173` for the website, `http://localhost:5000/api/health` for API health, and `http://localhost:5000/api-docs` for Swagger.
5. Stop with `Ctrl+C`, then `docker compose down`. To also erase local database data, use `docker compose down -v`.

## Demo accounts
All seeded passwords are `QuizNest@123`:
- Admin: `admin@quiznest.com`
- Teacher: `teacher@quiznest.com`
- Student: `student@quiznest.com`

Change demo passwords and JWT secret before any public deployment.

## Run without Docker (VS Code)
Requirements: Node.js 20+, PostgreSQL 15+ and npm.

### 1. Create database
Create a PostgreSQL database named `quiznest` (or use another name and update the URL).

### 2. Backend
```bash
cd backend
cp .env.example .env
```
On Windows PowerShell, use `Copy-Item .env.example .env` instead. Edit `.env` with your PostgreSQL username/password and a long random `JWT_SECRET`, then:
```bash
npm install
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```
Backend: `http://localhost:5000`.

### 3. Frontend (second terminal)
```bash
cd frontend
npm install
npm run dev
```
Frontend: `http://localhost:5173`.

If your API runs on a different URL, create `frontend/.env` with `VITE_API_URL=http://localhost:5000/api` and restart Vite.

## Main API routes
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET/POST /api/courses`, `POST /api/courses/:id/enrol`
- `POST /api/courses/:id/quizzes`, `GET /api/quizzes`, `POST /api/quizzes/:id/attempts`
- `POST /api/attempts/:id/submit`, `GET /api/results/mine`
- `POST /api/courses/:id/assignments`, `GET /api/assignments`
- `POST /api/assignments/:id/submit`, `GET /api/assignments/:id/submissions`, `PATCH /api/submissions/:id/grade`
- `GET /api/users`, `PATCH /api/users/:id` (Admin)

Send JWT as `Authorization: Bearer <token>` for protected endpoints. Full interactive docs: `/api-docs`.

## Important implementation notes
This is a runnable CCP starter/MVP, not a production-hardened learning management system. Quiz creation and assignment submission/grading are fully available through the documented API; the current UI includes sign-in, dashboards, course creation/enrolment, quiz attempts/results and assignment listing/creation. Add richer UI forms for authoring quiz questions, assignment submissions and grading as a next iteration. Before production, add rate limiting, stronger validation, password reset, audit logs, secure deployment secrets, HTTPS, automated tests and complete OpenAPI schemas. The browser should never receive correct-answer flags; the current quiz detail endpoint intentionally returns only option IDs/text.
