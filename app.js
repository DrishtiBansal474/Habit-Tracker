const STORAGE_KEY = "habitflow-habits-v1";
const NAME_STORAGE_KEY = "habitflow-user-name-v1";
const DEFAULT_USER_NAME = "Drishti";

const icons = {
  water: "💧",
  exercise: "🏃",
  read: "📖",
  meditate: "🧘",
  sleep: "🌙",
  food: "🥗",
};

const defaultHabits = [
  { id: "water", name: "Drink 8 glasses of water", icon: "water", completedDates: {} },
  { id: "exercise", name: "Morning exercise", icon: "exercise", completedDates: {} },
  { id: "read", name: "Read for 20 minutes", icon: "read", completedDates: {} },
];

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadHabits() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : structuredClone(defaultHabits);
  } catch {
    return structuredClone(defaultHabits);
  }
}

function loadUserName() {
  try {
    const savedName = localStorage.getItem(NAME_STORAGE_KEY);
    return savedName && savedName.trim() ? savedName.trim().slice(0, 40) : DEFAULT_USER_NAME;
  } catch {
    return DEFAULT_USER_NAME;
  }
}

let habits = loadHabits();
let userName = loadUserName();
let selectedDate = dateKey();
let activeFilter = "all";

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function shiftDate(days) {
  const date = new Date(`${selectedDate}T12:00:00`);
  date.setDate(date.getDate() + days);
  selectedDate = dateKey(date);
  render();
}

function getStreak(habit) {
  let streak = 0;
  const cursor = new Date(`${selectedDate}T12:00:00`);
  while (habit.completedDates[dateKey(cursor)]) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getWeekDays() {
  const today = new Date(`${selectedDate}T12:00:00`);
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date;
  });
}

function formatDisplayDate() {
  const date = new Date(`${selectedDate}T12:00:00`);
  if (selectedDate === dateKey()) return "Today";
  return date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function render() {
  const completedCount = habits.filter((habit) => habit.completedDates[selectedDate]).length;
  const progress = habits.length ? Math.round((completedCount / habits.length) * 100) : 0;
  const week = getWeekDays();
  const visibleHabits = habits.filter((habit) =>
    activeFilter === "all"
      ? true
      : activeFilter === "completed"
        ? habit.completedDates[selectedDate]
        : !habit.completedDates[selectedDate],
  );

  document.getElementById("root").innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><span class="brand-mark">H</span><span>HabitFlow</span></div>
        <nav class="nav" aria-label="Main navigation">
          <button class="nav-item active" type="button"><span>▦</span> Overview</button>
          <button class="nav-item" type="button" data-filter-nav="all"><span>◉</span> My Habits</button>
          <button class="nav-item" type="button" data-filter-nav="completed"><span>✓</span> Completed</button>
        </nav>
        <div class="sidebar-footer">
          <span class="avatar">${escapeHtml(getInitials(userName))}</span>
          <div><strong>${escapeHtml(userName)}</strong><small>Daily achiever</small></div>
        </div>
      </aside>

      <section class="main">
        <header class="topbar">
          <div>
            <p class="eyebrow">${new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
            <div class="greeting-row">
              <h1>Good morning, ${escapeHtml(userName)}</h1>
              <button class="edit-name" id="editName" type="button" aria-label="Change your name" title="Change your name">✎</button>
            </div>
          </div>
          <button class="add-habit-button" id="openModal" type="button"><span>＋</span> Add Habit</button>
        </header>

        <div class="date-switcher">
          <button type="button" data-direction="-1" aria-label="Previous day">‹</button>
          <span>${formatDisplayDate()}</span>
          <button type="button" data-direction="1" aria-label="Next day">›</button>
        </div>

        <section class="stats-grid">
          <article class="stat-card progress-card">
            <div class="stat-copy">
              <span class="stat-icon">◎</span>
              <div><small>Daily progress</small><strong>${completedCount} of ${habits.length}</strong></div>
            </div>
            <div class="progress-ring" style="--progress:${progress * 3.6}deg">
              <div>${progress}%</div>
            </div>
          </article>
          <article class="stat-card">
            <span class="stat-icon orange">🔥</span>
            <div><small>Best streak</small><strong>${habits.reduce((best, habit) => Math.max(best, getStreak(habit)), 0)} days</strong></div>
          </article>
          <article class="stat-card">
            <span class="stat-icon blue">✓</span>
            <div><small>Weekly done</small><strong>${countWeekCompleted(week)} habits</strong></div>
          </article>
        </section>

        <section class="habit-panel">
          <div class="panel-heading">
            <h2>Today's Habits</h2>
            <div class="filters" aria-label="Filter habits">
              ${["all", "pending", "completed"].map((filter) => `
                <button class="${activeFilter === filter ? "active" : ""}" type="button" data-filter="${filter}">
                  ${filter[0].toUpperCase() + filter.slice(1)}
                </button>`).join("")}

            </div>
          </div>
          <div class="habit-list">
            ${visibleHabits.length ? visibleHabits.map(habitCard).join("") : `
              <div class="empty-state"><span>🌱</span><strong>No habits here</strong><p>${activeFilter === "pending" ? "You completed every habit for this day." : "Add a habit to start building consistency."}</p></div>`}
          </div>
        </section>

        <section class="week-panel">
          <div class="panel-heading"><h2>This Week</h2><span>${week[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${week[6].toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div>
          <div class="week-row">
            ${week.map((date) => {
              const key = dateKey(date);
              const done = habits.filter((habit) => habit.completedDates[key]).length;
              const total = habits.length;
              const percent = total ? (done / total) * 100 : 0;
              return `<div class="week-day ${key === selectedDate ? "selected" : ""}" data-date="${key}">
                <span>${date.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2)}</span>
                <div class="day-progress"><i style="height:${percent}%"></i></div>
                <strong>${date.getDate()}</strong>
              </div>`;
            }).join("")}
          </div>
        </section>
      </section>
    </div>

    <div class="modal-backdrop" id="modalBackdrop" aria-hidden="true">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <button class="modal-close" id="closeModal" type="button" aria-label="Close">×</button>
        <h2 id="modalTitle">Create a new habit</h2>
        <form id="habitForm">
          <label for="habitName">Habit name</label>
          <input id="habitName" name="habitName" maxlength="60" placeholder="e.g. Take a morning walk" autocomplete="off" required />
          <label>Choose an icon</label>
          <div class="icon-picker">
            ${Object.entries(icons).map(([key, icon]) => `<button type="button" class="icon-choice ${key === "water" ? "selected" : ""}" data-icon="${key}" aria-label="${key}">${icon}</button>`).join("")}
          </div>
          <button class="submit-habit" type="submit">Create Habit</button>
        </form>
      </div>
    </div>
  `;

  bindEvents();
}

function habitCard(habit) {
  const completed = Boolean(habit.completedDates[selectedDate]);
  const streak = getStreak(habit);
  return `
    <article class="habit-card ${completed ? "completed" : ""}">
      <button class="habit-check" type="button" data-toggle="${habit.id}" aria-label="${completed ? "Mark incomplete" : "Mark complete"}" aria-pressed="${completed}">
        ${completed ? "✓" : ""}
      </button>
      <span class="habit-icon">${icons[habit.icon] || "✨"}</span>
      <div class="habit-info"><strong>${escapeHtml(habit.name)}</strong><small>${streak ? `${streak} day streak` : "Start your streak"}</small></div>
      <button class="delete-habit" type="button" data-delete="${habit.id}" aria-label="Delete ${escapeHtml(habit.name)}">⋯</button>
    </article>`;
}

function countWeekCompleted(week) {
  return week.reduce((total, date) =>
    total + habits.filter((habit) => habit.completedDates[dateKey(date)]).length, 0);
}

function bindEvents() {
  document.querySelectorAll("[data-direction]").forEach((button) =>
    button.addEventListener("click", () => shiftDate(Number(button.dataset.direction))));

  document.querySelectorAll("[data-toggle]").forEach((button) =>
    button.addEventListener("click", () => {
      const habit = habits.find((item) => item.id === button.dataset.toggle);
      if (!habit) return;
      if (habit.completedDates[selectedDate]) delete habit.completedDates[selectedDate];
      else habit.completedDates[selectedDate] = true;
      saveHabits();
      render();
    }));

  document.querySelectorAll("[data-delete]").forEach((button) =>
    button.addEventListener("click", () => {
      if (window.confirm("Delete this habit?")) {
        habits = habits.filter((habit) => habit.id !== button.dataset.delete);
        saveHabits();
        render();
      }
    }));

  document.querySelectorAll("[data-filter]").forEach((button) =>
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      render();
    }));

  document.querySelectorAll("[data-filter-nav]").forEach((button) =>
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filterNav;
      render();
    }));

  document.querySelectorAll("[data-date]").forEach((button) =>
    button.addEventListener("click", () => {
      selectedDate = button.dataset.date;
      render();
    }));

  document.getElementById("openModal").addEventListener("click", openModal);
  document.getElementById("editName").addEventListener("click", changeUserName);
  document.getElementById("closeModal").addEventListener("click", closeModal);
  document.getElementById("modalBackdrop").addEventListener("click", (event) => {
    if (event.target.id === "modalBackdrop") closeModal();
  });

  let chosenIcon = "water";
  document.querySelectorAll(".icon-choice").forEach((button) =>
    button.addEventListener("click", () => {
      chosenIcon = button.dataset.icon;
      document.querySelectorAll(".icon-choice").forEach((item) => item.classList.remove("selected"));
      button.classList.add("selected");
    }));

  document.getElementById("habitForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("habitName").value.trim();
    if (!name) return;
    habits.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      icon: chosenIcon,
      completedDates: {},
    });
    saveHabits();
    closeModal();
    activeFilter = "all";
    render();
           });

  document.addEventListener("keydown", handleEscape, { once: true });
}

function changeUserName() {
  const enteredName = window.prompt("What should HabitFlow call you?", userName);
  if (enteredName === null) return;

  const newName = enteredName.trim().slice(0, 40);
  if (!newName) {
    window.alert("Please enter a name.");
    return;
  }

  try {
    localStorage.setItem(NAME_STORAGE_KEY, newName);
  } catch {
    window.alert("Your name couldn't be saved in this browser. Please check your browser storage settings.");
    return;
  }

  userName = newName;
  render();
}

function openModal() {
  const backdrop = document.getElementById("modalBackdrop");
  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
  document.getElementById("habitName").focus();
}

function closeModal() {
  const backdrop = document.getElementById("modalBackdrop");
  backdrop.classList.remove("open");
  backdrop.setAttribute("aria-hidden", "true");
}

function handleEscape(event) {
  if (event.key === "Escape") closeModal();
}

render();
