# Assignment Grading API

A Node.js API for managing assignment submissions and grading.

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- PostgreSQL

## Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up PostgreSQL database:
   - Install PostgreSQL on your system
   - Create a new database named `assignment_grading_db`
   - Update the `DATABASE_URL` in your `.env` file with your PostgreSQL connection details

4. Set up environment variables:
   ```bash
   cp env.example .env
   ```
   Edit `.env` with your configuration values, especially the `DATABASE_URL`.

5. Set up the database:
   ```bash
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm test` - Run tests

## API Endpoints

The API includes endpoints for:
- Authentication
- Student management
- Teacher management
- Assignment submissions
- Grading

API documentation is available at `/api-docs` when the server is running. 