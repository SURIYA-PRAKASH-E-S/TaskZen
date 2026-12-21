# TaskZen

TaskZen is a full-stack project management app for organizing team workspaces, projects, tasks, subtasks, and notes. Users authenticate with JWTs and access project features according to their membership roles.

## Live Demo

- Frontend: [TaskZen](https://task-zen-snowy.vercel.app/)
- Backend: [TaskZen API](https://taskzen-7tpc.onrender.com)

## Application Screenshot

![TaskZen project dashboard](./screenshots/taskzen-dashboard.png)

## Features

- Account registration, login, email verification, and password recovery
- Project creation and team-member management with role-based access
- Task assignment, status tracking, and subtasks
- Optional Gemini-generated subtask suggestions
- Project notes
- User profile with persistent, uploaded profile image
- Responsive React interface

Profile images accept JPEG, PNG, and WebP files up to 5 MB. Files are stored on the backend, while the image URL and file path are saved in the user's existing MongoDB record.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite 6, Bootstrap 5, Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt, HTTP cookies |
| API client and routing | Axios, React Router |
| Email | Nodemailer, Mailgen |
| Optional AI | Google Gemini API |

## Architecture

```text
React + Vite
     │
     │  /api/v1 requests
     ▼
Express routes
     │
     ├── Authentication and project-permission middleware
     ├── Request validation
     ▼
Controllers ── Services and utilities
     │
     ▼
Mongoose models
     │
     ▼
MongoDB 
```

## Requirements

- Node.js 20.19 or later and npm
- MongoDB connection string
- SMTP credentials for verification and password-recovery emails
- Gemini API key (optional; only for AI subtask suggestions)

## Installation

```bash
git clone https://github.com/SURIYA-PRAKASH-E-S/TaskZen.git
cd TaskZen
npm install
cd frontend
npm install
cd ..
```

## Environment Variables

Create a `.env` file in the repository root:

```env
PORT=5000
MONGO_URL=your_mongodb_connection_string
CORS_ORIGIN=http://localhost:5173

ACCESS_TOKEN_SECRET=replace_with_a_long_random_secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=replace_with_a_different_long_random_secret
REFRESH_TOKEN_EXPIRY=10d

MAILTRAP_SMTP_HOST=your_smtp_host
MAILTRAP_SMTP_PORT=your_smtp_port
MAILTRAP_SMTP_USER=your_smtp_username
MAILTRAP_SMTP_PASS=your_smtp_password

FORGOT_PASSWORD_REDIRECT_URL=http://localhost:5173/reset-password
GEMINI_API_KEY=your_gemini_api_key

# Optional; defaults to public/images/profiles
PROFILE_UPLOAD_DIR=./public/images/profiles
```

Keep `.env` private and never commit real credentials. `GEMINI_API_KEY` is only needed for AI-generated subtasks.

For frontend development, Vite proxies `/api` and `/images` to `http://localhost:5000` by default. To use another backend address, set `VITE_BACKEND_URL` in the frontend environment. For a separately hosted API, set `VITE_API_URL` to its API base, such as `https://api.example.com/api/v1`.

## Run Locally

Start the backend from the repository root:

```bash
npm run dev
```

In another terminal, start the frontend:

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`. The API listens on `http://localhost:5000` by default.

Frontend scripts (run from `frontend/`):

```bash
npm run dev
npm run build
npm run preview
npm run lint
```

## API Overview

API base path: `/api/v1`

- `/auth/*` - authentication, current-user details, and profile image upload
- `PUT /auth/avatar` - authenticated profile image upload (`multipart/form-data`, field name `avatar`)
- `/projects/*` - projects and team members
- `/tasks/*` - tasks and subtasks
- `/notes/*` - project notes
- `/healthcheck` - API health check

## Profile Image Storage in Production

Profile image files use local backend storage. On hosts with an ephemeral filesystem, configure a persistent disk and set `PROFILE_UPLOAD_DIR` to a directory on that disk (for example, `/var/data/profile-images`). The backend serves images at `/images/profiles/`; uploaded files and the saved MongoDB URL remain available after refresh and sign-in as long as the configured storage persists.

>>***Note: This Project for Practice and Learning Purpose.***