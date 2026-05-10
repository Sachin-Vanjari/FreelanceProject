# Dance Academy Management System

A lightweight admin dashboard for a dance academy with customer management, course enrollments, payment tracking, and receipt generation.

## Project structure

- `server/` — Node.js + Express backend with MongoDB and JWT auth
- `client/` — React + Vite frontend with Tailwind CSS and PDF receipt generation

## Getting started

1. Create environment files:
   - `server/.env` from `server/.env.example`
   - `client/.env` from `client/.env.example`

2. Install dependencies:
   - `cd server && npm install`
   - `cd ../client && npm install`

3. Start the backend and frontend:
   - `cd server && npm run dev`
   - `cd ../client && npm run dev`

4. Open the frontend at `http://localhost:5173`

## Default admin credentials

- Email: `admin@danceacademy.com`
- Password: `dance1234`

> The server seeds the admin user automatically when it starts.

## Notes

- The backend stores customers, enrollments, payments, and receipts in MongoDB.
- The frontend generates a PDF receipt on demand using `jspdf`.
- Protect routes by requiring JWT token stored in browser local storage.
