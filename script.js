const $ = (selector) => document.querySelector(selector);

function createDefaultProgram() {
  const weeks = [

    
  ];
  weeks.splice(5);
  createDefaultProgram();

  const sessions = [];

  weeks.forEach((week, weekIndex) => {
    const weekSessions = [];

    week.forEach((tasks, sessionIndex) => {
      weekSessions.push({
        id: crypto.randomUUID(),
        title: `جلسه ${sessionIndex + 1}`,
        tasks: tasks.map(([name, description]) => ({
          id: crypto.randomUUID(),
          name,
          description,
        })),
      });
    });

    sessions.push(weekSessions);
  });

  return sessions;
}

const STORAGE_KEY = "fightCampProgram";
const PROGRESS_KEY = "fightCampProgress";

let program = loadProgram();
let progress = loadProgress();

let selectedWeek = 0;
let selectedSession = 0;
let editingWeek = 0;
let editingSession = 0;

function loadProgram() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : createDefaultProgram();
  } catch {
    return createDefaultProgram();
  }
}

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveProgram() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(program));
}

function saveProgress() {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

function getSessionKey(session) {
  return session.id;
}

function getSessionProgress(session) {
  return (
    progress[getSessionKey(session)] || {
      completed: [],
      score: "",
    }
  );
}

function getAllSessions() {
  return program.flat();
}

function showPage(pageName) {
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });

  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.classList.remove("active");
  });

  $(`#${pageName}`).classList.add("active");
  $(`.nav-btn[data-page="${pageName}"]`).classList.add("active");

  if (pageName === "dashboard") renderDashboard();
  if (pageName === "program") renderProgram();
  if (pageName === "settings") renderSettings();
}

document.querySelectorAll(".nav-btn").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

// DASHBOARD

function renderDashboard() {
  const sessions = getAllSessions();
  const total = sessions.length;

  let completed = 0;
  let completedTasks = 0;
  let allTasks = 0;

  sessions.forEach((session) => {
    const state = getSessionProgress(session);

    allTasks += session.tasks.length;
    completedTasks += state.completed.length;

    if (
      session.tasks.length > 0 &&
      session.tasks.every((task) => state.completed.includes(task.id))
    ) {
      completed++;
    }
  });

  const percent = allTasks ? Math.round((completedTasks / allTasks) * 100) : 0;

  $("#totalSessions").textContent = total;
  $("#completedSessions").textContent = completed;
  $("#progressPercent").textContent = `${percent}%`;
  $("#progressBar").style.width = `${percent}%`;
  $("#progressLabel").textContent = `${percent} از 100`;

  $("#recentActivity").innerHTML =
    sessions
      .slice(0,5)
      .map((session, index) => {
        const state = getSessionProgress(session);
        const done = session.tasks.filter((task) =>
          state.completed.includes(task.id),
        ).length;

        return `
      <div class="recent-item">
        <span>${session.title}</span>
        <span>${done} / ${session.tasks.length} تمرین</span>
      </div>
    `;
      })
      .join("") || `<p class="muted">هنوز جلسه‌ای ساخته نشده.</p>`;
}

// PROGRAM

function renderProgram() {
  $("#programCount").textContent = `${getAllSessions().length} جلسه`;

  $("#weekTabs").innerHTML = program
    .slice(0, 4)
    .map(
      (week, index) => `
    <button class="week-tab ${index === selectedWeek ? "active" : ""}"
      data-week="${index}">
      هفته ${index + 1}
    </button>
  `,
    )
    .join("");

  document.querySelectorAll(".week-tab").forEach((button) => {
    button.addEventListener("click", () => {
      selectedWeek = Number(button.dataset.week);
      selectedSession = 0;
      renderProgram();
    });
  });

  const sessions = program[selectedWeek] || [];

  $("#sessionList").innerHTML =
    sessions
      .map((session, index) => {
        const state = getSessionProgress(session);
        const done =
          session.tasks.length > 0 &&
          session.tasks.every((task) => state.completed.includes(task.id));

        return `
      <button class="session-card ${index === selectedSession ? "active" : ""}"
        data-session="${index}">
        ${session.title}
        <small>${done ? "تکمیل شده" : `${state.completed.length} از ${session.tasks.length} تمرین`}</small>
      </button>
    `;
      })
      .join("") || `<p class="muted">این هفته هنوز جلسه‌ای ندارد.</p>`;

  document.querySelectorAll(".session-card").forEach((button) => {
    button.addEventListener("click", () => {
      selectedSession = Number(button.dataset.session);
      renderProgram();
    });
  });

  renderSessionDetails();
}

function renderSessionDetails() {
  const session = program[selectedWeek]?.[selectedSession];

  if (!session) {
    $("#sessionDetails").innerHTML =
      `<div class="empty-state">جلسه‌ای برای نمایش وجود ندارد.</div>`;
    return;
  }

  const state = getSessionProgress(session);

  $("#sessionDetails").innerHTML = `
    <div class="section-heading">
      <div>
        <p class="eyebrow">TRAINING SESSION</p>
        <h2>${escapeHTML(session.title)}</h2>
      </div>
      <span>${state.completed.length} / ${session.tasks.length}</span>
    </div>

    <div class="task-list">
      ${session.tasks
        .map((task) => {
          const checked = state.completed.includes(task.id);

          return `
          <label class="task-item ${checked ? "done" : ""}">
            <input type="checkbox"
              data-task="${task.id}"
              ${checked ? "checked" : ""}>
            <span>
              <strong class="task-name">${escapeHTML(task.name)}</strong>
              <small class="muted">${escapeHTML(task.description)}</small>
            </span>
          </label>
        `;
        })
        .join("")}
    </div>

    <div class="score-area">
      <label for="sessionScore">امتیاز این جلسه از ۱۰:</label>
      <input id="sessionScore" type="number" min="0" max="10"
        value="${state.score}" placeholder="مثلاً ۸">
      <button class="primary-btn" id="saveScoreBtn">ثبت امتیاز</button>
    </div>
  `;

  document.querySelectorAll("[data-task]").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const taskId = checkbox.dataset.task;
      const current = getSessionProgress(session);

      if (checkbox.checked) {
        if (!current.completed.includes(taskId)) {
          current.completed.push(taskId);
        }
      } else {
        current.completed = current.completed.filter((id) => id !== taskId);
      }

      progress[getSessionKey(session)] = current;
      saveProgress();
      renderProgram();
      renderDashboard();
    });
  });

  $("#saveScoreBtn").addEventListener("click", () => {
    const score = $("#sessionScore").value;

    if (score === "" || Number(score) < 0 || Number(score) > 10) {
      alert("امتیاز باید عددی بین ۰ تا ۱۰ باشد.");
      return;
    }

    state.score = Number(score);
    progress[getSessionKey(session)] = state;
    saveProgress();
    alert("امتیاز ذخیره شد.");
    renderDashboard();
  });
}

// SETTINGS

function renderSettings() {
  $("#editWeek").innerHTML = program
    .slice(0, 4)
    .map((week, index) => `<option value="${index}">هفته ${index + 1}</option>`)
    .join("___");

  editingWeek = Math.min(editingWeek, Math.max(program.length - 1, 0));
  $("#editWeek").value = editingWeek;

  renderEditSessions();
}

function renderEditSessions() {
  const sessions = program[editingWeek] || [];

  $("#editSession").innerHTML = sessions
    .slice(0, 4)
    .map(
      (session, index) =>
        `<option value="${index}">${escapeHTML(session.title)}</option>`,
    )
    .join("");

  editingSession = Math.min(editingSession, Math.max(sessions.length - 1, 0));
  $("#editSession").value = sessions.length ? editingSession : "";

  renderExerciseEditor();
}

function renderExerciseEditor() {
  const session = program[editingWeek]?.[editingSession];

  $("#sessionTitle").value = session?.title || "";

  if (!session) {
    $("#exerciseEditor").innerHTML =
      `<p class="muted">برای این هفته جلسه‌ای وجود ندارد. یک جلسه جدید بساز.</p>`;
    return;
  }

  $("#exerciseEditor").innerHTML =
    session.tasks
      .map(
        (task, index) => `
    <div class="exercise-row" data-exercise="${task.id}">
      <input class="exercise-name" type="text"
        value="${escapeAttribute(task.name)}"
        placeholder="نام تمرین">
      <input class="exercise-description" type="text"
        value="${escapeAttribute(task.description)}"
        placeholder="توضیحات تمرین">
      <button class="remove-exercise" data-remove="${task.id}">حذف</button>
    </div>
  `,
      )
      .join("") || `<p class="muted">هنوز تمرینی اضافه نشده.</p>`;

  document.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      const taskId = button.dataset.remove;
      session.tasks = session.tasks.filter((task) => task.id !== taskId);

      const state = getSessionProgress(session);
      state.completed = state.completed.filter((id) => id !== taskId);
      progress[session.id] = state;
      saveProgress();

      renderExerciseEditor();
    });
  });
}

$("#editWeek").addEventListener("change", () => {
  editingWeek = Number($("#editWeek").value);
  editingSession = 0;
  renderEditSessions();
});

$("#editSession").addEventListener("change", () => {
  editingSession = Number($("#editSession").value);
  renderExerciseEditor();
});

$("#addExerciseBtn").addEventListener("click", () => {
  const session = program[editingWeek]?.[editingSession];

  if (!session) {
    alert("ابتدا یک جلسه بساز.");
    return;
  }

  session.tasks.push({
    id: crypto.randomUUID(),
    name: "تمرین جدید",
    description: "توضیحات تمرین",
  });

  renderExerciseEditor();
});

$("#saveSessionBtn").addEventListener("click", () => {
  const session = program[editingWeek]?.[editingSession];

  if (!session) return;

  session.title = $("#sessionTitle").value.trim() || "جلسه جدید";

  document.querySelectorAll(".exercise-row").forEach((row) => {
    const task = session.tasks.find((item) => item.id === row.dataset.exercise);

    if (!task) return;

    task.name = row.querySelector(".exercise-name").value.trim();
    task.description = row.querySelector(".exercise-description").value.trim();
  });

  saveProgram();

  $("#settingsMessage").textContent = "تغییرات با موفقیت ذخیره شد.";
  renderEditSessions();
  renderProgram();
  renderDashboard();
});

$("#addSessionBtn").addEventListener("click", () => {
  if (!program[editingWeek]) return;

    if (program[editingWeek].length >= 5) {
    alert("بسته داش.5 جلسه تمرین کردی.برو یکم جق بزن مرد");
    return;
  }

  const newSession = {
    id: crypto.randomUUID(),
    title: `جلسه ${program[editingWeek].length + 1}`,
    tasks: [],
  };

  program[editingWeek].push(newSession);
  editingSession = program[editingWeek].length - 1;

  saveProgram();
  renderEditSessions();
  renderProgram();
  renderDashboard();

  $("#settingsMessage").textContent = "جلسه جدید ساخته شد.";
});

$("#deleteSessionBtn").addEventListener("click", () => {
  const session = program[editingWeek]?.[editingSession];

  if (!session) return;

  if (!confirm("این جلسه حذف شود؟")) return;

  delete progress[session.id];
  program[editingWeek].splice(editingSession, 1);

  editingSession = 0;
  saveProgram();
  saveProgress();

  renderEditSessions();
  renderProgram();
  renderDashboard();

  $("#settingsMessage").textContent = "جلسه حذف شد.";
});

$("#resetProgramBtn").addEventListener("click", () => {
  if (!confirm("برنامه به حالت اولیه برگردد؟ پیشرفت تمرین‌ها هم پاک می‌شود.")) {
    return;
  }

  program = createDefaultProgram();
  progress = {};
  selectedWeek = 0;
  selectedSession = 0;
  editingWeek = 0;
  editingSession = 0;

  saveProgram();
  saveProgress();

  renderSettings();
  renderProgram();
  renderDashboard();

  $("#settingsMessage").textContent = "برنامه اولیه بازگردانی شد.";
});

// SECURITY HELPERS

function escapeHTML(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char],
  );
}

function escapeAttribute(value) {
  return escapeHTML(value);
}

// START

renderDashboard();
renderProgram();
renderSettings();
