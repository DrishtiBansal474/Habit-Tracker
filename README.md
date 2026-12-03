# HabitFlow

HabitFlow is a habit tracker built with React, Express, and MySQL. Habits, completion history, and your display name are stored in the MySQL database.

## Requirements

- Node.js 18 or newer
- MySQL 8 or newer

## Setup

1. Install the project dependencies:

   ```bash
   npm install
   ```

2. Create and seed the database by running `schema.sql` in MySQL:

   ```bash
   mysql -u root -p < schema.sql
   ```

3. Copy `.env.example` to `.env` and set your MySQL connection details.

4. Start the development app:

   ```bash
   npm run dev
   ```

   Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## Production

```bash
npm run build
npm start
```

The Express server serves the built React app and its `/api` endpoints. Configure the database with environment variables listed in `.env.example` before starting it.

## Project structure

- `src/App.jsx` - React interface and habit tracker interactions
- `src/main.jsx` - React entry point
- `style.css` - Responsive application styles
- `server.js` - Express API and MySQL persistence
- `schema.sql` - MySQL tables and starter habits
- `.env.example` - Database and server configuration template
