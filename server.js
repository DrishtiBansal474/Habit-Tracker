const path = require("node:path");
const crypto = require("node:crypto");
require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
const port = Number(process.env.PORT || 3001);

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "habitflow",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

app.use(express.json({ limit: "32kb" }));

async function getState() {
  const [habits] = await pool.query("SELECT id, name, icon FROM habits ORDER BY created_at, id");
  const [completions] = await pool.query(
    "SELECT habit_id, DATE_FORMAT(completed_on, '%Y-%m-%d') AS completed_on FROM completions",
  );
  const [settings] = await pool.query("SELECT user_name FROM settings WHERE id = 1");
  const completedDatesByHabit = new Map();
  for (const completion of completions) {
    if (!completedDatesByHabit.has(completion.habit_id)) {
      completedDatesByHabit.set(completion.habit_id, {});
    }
    completedDatesByHabit.get(completion.habit_id)[completion.completed_on] = true;
  }
  return {
    habits: habits.map((habit) => ({
      ...habit,
      completedDates: completedDatesByHabit.get(habit.id) || {},
    })),
    userName: settings[0]?.user_name || "Drishti",
  };
}

app.get("/api/state", async (_request, response, next) => {
  try {
    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.post("/api/habits", async (request, response, next) => {
  try {
    const name = typeof request.body.name === "string" ? request.body.name.trim() : "";
    const icon = typeof request.body.icon === "string" ? request.body.icon : "";
    if (!name || name.length > 60 || !["water", "exercise", "read", "meditate", "sleep", "food"].includes(icon)) {
      return response.status(400).json({ error: "Enter a habit name and choose a valid icon." });
    }
    const id = crypto.randomUUID();
    await pool.execute("INSERT INTO habits (id, name, icon) VALUES (?, ?, ?)", [id, name, icon]);
    response.status(201).json({ id, name, icon, completedDates: {} });
  } catch (error) {
    next(error);
  }
});

app.put("/api/habits/:id/completions/:date", async (request, response, next) => {
  try {
    const { id, date } = request.params;
    const { completed } = request.body;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || typeof completed !== "boolean") {
      return response.status(400).json({ error: "Provide a valid date and completion status." });
    }
    const [habits] = await pool.execute("SELECT id FROM habits WHERE id = ?", [id]);
    if (!habits.length) return response.status(404).json({ error: "Habit not found." });
    if (completed) {
      await pool.execute(
        "INSERT INTO completions (habit_id, completed_on) VALUES (?, ?) ON DUPLICATE KEY UPDATE completed_on = VALUES(completed_on)",
        [id, date],
      );
    } else {
      await pool.execute("DELETE FROM completions WHERE habit_id = ? AND completed_on = ?", [id, date]);
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.delete("/api/habits/:id", async (request, response, next) => {
  try {
    const [result] = await pool.execute("DELETE FROM habits WHERE id = ?", [request.params.id]);
    if (!result.affectedRows) return response.status(404).json({ error: "Habit not found." });
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.put("/api/settings/name", async (request, response, next) => {
  try {
    const name = typeof request.body.name === "string" ? request.body.name.trim() : "";
    if (!name || name.length > 40) {
      return response.status(400).json({ error: "Enter a name of 1 to 40 characters." });
    }
    await pool.execute(
      "INSERT INTO settings (id, user_name) VALUES (1, ?) ON DUPLICATE KEY UPDATE user_name = VALUES(user_name)",
      [name],
    );
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

const clientBuild = path.join(__dirname, "dist");
app.use(express.static(clientBuild));
app.get("*", (_request, response, next) => {
  response.sendFile(path.join(clientBuild, "index.html"), (error) => {
    if (error) next();
  });
});

app.use((error, _request, response, _next) => {
  console.error(error);
  if (response.headersSent) return;
  response.status(500).json({ error: "A server error occurred. Check the server logs for details." });
});

async function start() {
  try {
    await pool.query("SELECT 1");
    app.listen(port, () => console.log(`HabitFlow server listening on port ${port}`));
  } catch (error) {
    console.error("Could not connect to MySQL. Check your .env settings and run schema.sql.", error);
    process.exitCode = 1;
    await pool.end();
  }
}

start();
