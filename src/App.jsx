import { useCallback, useEffect, useMemo, useState } from "react";

const icons = {
  water: "💧",
  exercise: "🏃",
  read: "📖",
  meditate: "🧘",
  sleep: "🌙",
  food: "🥗",
};

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getWeekDays(selectedDate) {
  const date = new Date(`${selectedDate}T12:00:00`);
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return day;
  });
}

function getStreak(habit, selectedDate) {
  let streak = 0;
  const cursor = new Date(`${selectedDate}T12:00:00`);
  while (habit.completedDates[dateKey(cursor)]) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function displayDate(selectedDate) {
  if (selectedDate === dateKey()) return "Today";
  return new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

async function request(path, options) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
      ...options?.headers,
    },
  });
  if (response.status === 204) return null;
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

function App() {
  const [habits, setHabits] = useState([]);
  const [userName, setUserName] = useState("Drishti");
  const [selectedDate, setSelectedDate] = useState(dateKey());
  const [activeFilter, setActiveFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [habitName, setHabitName] = useState("");
  const [chosenIcon, setChosenIcon] = useState("water");

  const loadState = useCallback(async () => {
    const state = await request("/api/state");
    setHabits(state.habits);
    setUserName(state.userName);
  }, []);

  useEffect(() => {
    loadState()
      .catch((loadError) => setError(loadError.message))
      .finally(() => setIsLoading(false));
  }, [loadState]);

  useEffect(() => {
    if (!isModalOpen) return undefined;
    function handleEscape(event) {
      if (event.key === "Escape") setIsModalOpen(false);
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isModalOpen]);

  const runMutation = async (operation) => {
    setError("");
    try {
      await operation();
      await loadState();
      return true;
    } catch (mutationError) {
      setError(mutationError.message);
      return false;
    }
  };

  const week = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const completedCount = habits.filter((habit) => habit.completedDates[selectedDate]).length;
  const progress = habits.length ? Math.round((completedCount / habits.length) * 100) : 0;
  const visibleHabits = habits.filter((habit) => {
    if (activeFilter === "completed") return habit.completedDates[selectedDate];
    if (activeFilter === "pending") return !habit.completedDates[selectedDate];
    return true;
  });
  const bestStreak = habits.reduce(
    (best, habit) => Math.max(best, getStreak(habit, selectedDate)),
    0,
  );
  const weeklyDone = week.reduce(
    (total, day) => total + habits.filter((habit) => habit.completedDates[dateKey(day)]).length,
    0,
  );
  const initials = userName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  function shiftDate(days) {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + days);
    setSelectedDate(dateKey(date));
  }

  async function submitHabit(event) {
    event.preventDefault();
    const name = habitName.trim();
    if (!name) return;
    const saved = await runMutation(() =>
      request("/api/habits", {
        method: "POST",
        body: JSON.stringify({ name, icon: chosenIcon }),
      }),
    );
    if (!saved) return;
    setHabitName("");
    setChosenIcon("water");
    setIsModalOpen(false);
    setActiveFilter("all");
  }

  async function changeName() {
    const enteredName = window.prompt("What should HabitFlow call you?", userName);
    if (enteredName === null) return;
    const name = enteredName.trim().slice(0, 40);
    if (!name) {
      window.alert("Please enter a name.");
      return;
    }
    await runMutation(() =>
      request("/api/settings/name", {
        method: "PUT",
        body: JSON.stringify({ name }),
      }),
    );
  }

  async function toggleHabit(habit) {
    const completed = !habit.completedDates[selectedDate];
    await runMutation(() =>
      request(`/api/habits/${habit.id}/completions/${selectedDate}`, {
        method: "PUT",
        body: JSON.stringify({ completed }),
      }),
    );
  }

  async function deleteHabit(habit) {
    if (!window.confirm("Delete this habit?")) return;
    await runMutation(() =>
      request(`/api/habits/${habit.id}`, { method: "DELETE" }),
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">H</span>
          <span>HabitFlow</span>
        </div>
        <nav className="nav" aria-label="Main navigation">
          <button className="nav-item active" type="button">
            <span>▦</span> Overview
          </button>
          <button className="nav-item" type="button" onClick={() => setActiveFilter("all")}>
            <span>◉</span> My Habits
          </button>
          <button className="nav-item" type="button" onClick={() => setActiveFilter("completed")}>
            <span>✓</span> Completed
          </button>
        </nav>
        <div className="sidebar-footer">
          <span className="avatar">{initials}</span>
          <div>
            <strong>{userName}</strong>
            <small>Daily achiever</small>
          </div>
        </div>
      </aside>

      <section className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">
              {new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
            <div className="greeting-row">
              <h1>Good morning, {userName}</h1>
              <button
                className="edit-name"
                type="button"
                onClick={changeName}
                aria-label="Change your name"
                title="Change your name"
              >
                ✎
              </button>
            </div>
          </div>
          <button className="add-habit-button" type="button" onClick={() => setIsModalOpen(true)}>
            <span>＋</span> Add Habit
          </button>
        </header>

        <div className="date-switcher">
          <button type="button" onClick={() => shiftDate(-1)} aria-label="Previous day">‹</button>
          <span>{displayDate(selectedDate)}</span>
          <button type="button" onClick={() => shiftDate(1)} aria-label="Next day">›</button>
        </div>

        {error && <div className="error-message" role="alert">{error}</div>}

        <section className="stats-grid">
          <article className="stat-card progress-card">
            <div className="stat-copy">
              <span className="stat-icon">◎</span>
              <div><small>Daily progress</small><strong>{completedCount} of {habits.length}</strong></div>
            </div>
            <div className="progress-ring" style={{ "--progress": `${progress * 3.6}deg` }}>
              <div>{progress}%</div>
            </div>
          </article>
          <article className="stat-card">
            <span className="stat-icon orange">🔥</span>
            <div><small>Best streak</small><strong>{bestStreak} days</strong></div>
          </article>
          <article className="stat-card">
            <span className="stat-icon blue">✓</span>
            <div><small>Weekly done</small><strong>{weeklyDone} habits</strong></div>
          </article>
        </section>

        <section className="habit-panel">
          <div className="panel-heading">
            <h2>Today's Habits</h2>
            <div className="filters" aria-label="Filter habits">
              {["all", "pending", "completed"].map((filter) => (
                <button
                  className={activeFilter === filter ? "active" : ""}
                  type="button"
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter[0].toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="habit-list">
            {isLoading ? (
              <div className="empty-state"><strong>Loading your habits…</strong></div>
            ) : visibleHabits.length ? (
              visibleHabits.map((habit) => {
                const completed = Boolean(habit.completedDates[selectedDate]);
                const streak = getStreak(habit, selectedDate);
                return (
                  <article className={`habit-card ${completed ? "completed" : ""}`} key={habit.id}>
                    <button
                      className="habit-check"
                      type="button"
                      onClick={() => toggleHabit(habit)}
                      aria-label={completed ? "Mark incomplete" : "Mark complete"}
                      aria-pressed={completed}
                    >
                      {completed ? "✓" : ""}
                    </button>
                    <span className="habit-icon">{icons[habit.icon] || "✨"}</span>
                    <div className="habit-info">
                      <strong>{habit.name}</strong>
                      <small>{streak ? `${streak} day streak` : "Start your streak"}</small>
                    </div>
                    <button
                      className="delete-habit"
                      type="button"
                      onClick={() => deleteHabit(habit)}
                      aria-label={`Delete ${habit.name}`}
                    >
                      ⋯
                    </button>
                  </article>
                );
              })
            ) : (
              <div className="empty-state">
                <span>🌱</span>
                <strong>No habits here</strong>
                <p>
                  {activeFilter === "pending"
                    ? "You completed every habit for this day."
                    : "Add a habit to start building consistency."}
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="week-panel">
          <div className="panel-heading">
            <h2>This Week</h2>
            <span>
              {week[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} –{" "}
              {week[6].toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
          </div>
          <div className="week-row">
            {week.map((day) => {
              const key = dateKey(day);
              const done = habits.filter((habit) => habit.completedDates[key]).length;
              const percent = habits.length ? (done / habits.length) * 100 : 0;
              return (
                <button
                  className={`week-day ${key === selectedDate ? "selected" : ""}`}
                  key={key}
                  type="button"
                  onClick={() => setSelectedDate(key)}
                  aria-label={day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                >
                  <span>{day.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2)}</span>
                  <div className="day-progress"><i style={{ height: `${percent}%` }} /></div>
                  <strong>{day.getDate()}</strong>
                </button>
              );
            })}
          </div>
        </section>
      </section>

      <div
        className={`modal-backdrop ${isModalOpen ? "open" : ""}`}
        aria-hidden={!isModalOpen}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsModalOpen(false);
        }}
      >
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
          <button
            className="modal-close"
            type="button"
            onClick={() => setIsModalOpen(false)}
            aria-label="Close"
          >
            ×
          </button>
          <h2 id="modalTitle">Create a new habit</h2>
          <form onSubmit={submitHabit}>
            <label htmlFor="habitName">Habit name</label>
            <input
              id="habitName"
              name="habitName"
              maxLength={60}
              placeholder="e.g. Take a morning walk"
              autoComplete="off"
              required
              autoFocus={isModalOpen}
              value={habitName}
              onChange={(event) => setHabitName(event.target.value)}
            />
            <label>Choose an icon</label>
            <div className="icon-picker">
              {Object.entries(icons).map(([key, icon]) => (
                <button
                  type="button"
                  className={`icon-choice ${key === chosenIcon ? "selected" : ""}`}
                  key={key}
                  onClick={() => setChosenIcon(key)}
                  aria-label={key}
                  aria-pressed={key === chosenIcon}
                >
                  {icon}
                </button>
              ))}
            </div>
            <button className="submit-habit" type="submit">Create Habit</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default App;
