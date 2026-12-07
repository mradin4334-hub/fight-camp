const $ = (selector) => document.querySelector(selector);

const STORAGE_KEY = "fightCampProgram";
const PROGRESS_KEY = "fightCampProgress";

let program = loadProgram();
let progress = loadProgress();

let selectedWeek = 0;
let selectedSession = 0;

let editingWeek = 0;
let editingSession = 0;

// ------------------------------
// STORAGE
// ------------------------------

function loadProgram() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function loadProgress() {
  try {
    const saved = localStorage.getItem(PROGRESS_KEY);
    return saved ? JSON.parse(saved) : {};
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

// ------------------------------
// HELPERS
// ------------------------------

function getAllSessions() {
  return program.flat();
}

function getTotalExercises() {
  return getAllSessions().reduce((total, session) => {
    return total + session.tasks.length;
  }, 0);
}

function getCompletedExercises() {
  return getAllSessions().reduce((total, session) => {
    return total + session.tasks.filter((task) => progress[task.id]).length;
  }, 0);
}

function getCompletedSessions() {
  return getAllSessions().filter((session) => {
    return (
      session.tasks.length > 0 &&
      session.tasks.every((task) => progress[task.id])
    );
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(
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

function createId() {
  return crypto.randomUUID();
}

// ------------------------------
// PAGE NAVIGATION
// ------------------------------

function showPage(pageName) {
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });

  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.classList.remove("active");
  });

  const page = document.getElementById(pageName);
  const navButton = document.querySelector(`.nav-btn[data-page="${pageName}"]`);

  if (page) page.classList.add("active");
  if (navButton) navButton.classList.add("active");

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

// ------------------------------
// DASHBOARD
// ------------------------------

function renderDashboard() {
  const sessions = getAllSessions();
  const completed = getCompletedSessions().length;

  const total = sessions.length;

  const totalExercises = getTotalExercises();
  const completedExercises = getCompletedExercises();

  const percent =
    totalExercises === 0
      ? 0
      : Math.round((completedExercises / totalExercises) * 100);

  $("#totalSessions").textContent = total;
  $("#completedSessions").textContent = completed;
  $("#progressPercent").textContent = percent + "%";

  $("#progressLabel").textContent =
    `${completedExercises} از ${totalExercises}`;

  $("#progressBar").style.width = percent + "%";

  $("#recentActivity").innerHTML = sessions.length
    ? sessions
        .slice(-5)
        .reverse()
        .map((session) => {
          const done = session.tasks.filter((task) => progress[task.id]).length;

          return `
          <div class="recent-item">
            <div>
              <strong>${escapeHTML(session.title)}</strong>
              <small>${done} از ${session.tasks.length} تمرین انجام شده</small>
            </div>
            <span>${session.tasks.length ? Math.round((done / session.tasks.length) * 100) : 0}%</span>
          </div>
        `;
        })
        .join("")
    : `<div class="empty-state">هنوز جلسه‌ای ساخته نشده است.</div>`;
}

// ------------------------------
// PROGRAM PAGE
// ------------------------------

function renderProgram() {
  if (selectedWeek >= program.length) {
    selectedWeek = Math.max(program.length - 1, 0);
  }

  $("#programCount").textContent = `${getAllSessions().length} جلسه`;

  $("#weekTabs").innerHTML = program
    .map(
      (week, index) => `
    <button
      class="week-tab ${selectedWeek === index ? "active" : ""}"
      data-week="${index}">
      هفته ${index + 1}
    </button>
  `,
    )
    .join("");

  document.querySelectorAll("[data-week]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedWeek = Number(button.dataset.week);
      selectedSession = 0;
      renderProgram();
    });
  });

  const sessions = program[selectedWeek] || [];

  $("#sessionList").innerHTML = sessions.length
    ? sessions
        .map((session, index) => {
          const done = session.tasks.filter((task) => progress[task.id]).length;
          const percent = session.tasks.length
            ? Math.round((done / session.tasks.length) * 100)
            : 0;

          return `
          <button
            class="session-card ${selectedSession === index ? "active" : ""}"
            data-session="${index}">
            <span>${escapeHTML(session.title)}</span>
            <small>${done}/${session.tasks.length} تمرین</small>
            <div class="progress-track">
              <div class="progress-fill" style="width:${percent}%"></div>
            </div>
          </button>
        `;
        })
        .join("")
    : `<div class="empty-state">در این هفته هنوز جلسه‌ای وجود ندارد.</div>`;

  document.querySelectorAll("[data-session]").forEach((button) => {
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
    $("#sessionDetails").innerHTML = `
      <div class="empty-state">
        برای مشاهده جزئیات، یک جلسه رو انتخاب کن.
      </div>
    `;
    return;
  }

  $("#sessionDetails").innerHTML = `
    <div class="section-heading">
      <div>
        <p class="eyebrow">TRAINING SESSION</p>
        <h2>${escapeHTML(session.title)}</h2>
      </div>
      <span>${session.tasks.length} تمرین</span>
    </div>

    <div class="task-list">
      ${
        session.tasks.length
          ? session.tasks
              .map(
                (task) => `
        <label class="task-item">
          <input
            type="checkbox"
            data-task="${task.id}"
            ${progress[task.id] ? "checked" : ""}
          >
          <div>
            <strong>${escapeHTML(task.name)}</strong>
            <p>${escapeHTML(task.description)}</p>
          </div>
        </label>
      `,
              )
              .join("")
          : `
        <div class="empty-state">این جلسه هنوز تمرینی ندارد.</div>
      `
      }
    </div>
  `;

  document.querySelectorAll("[data-task]").forEach((input) => {
    input.addEventListener("change", () => {
      const taskId = input.dataset.task;

      if (input.checked) {
        progress[taskId] = true;
      } else {
        delete progress[taskId];
      }

      saveProgress();
      renderProgram();
      renderDashboard();
    });
  });
}

// ------------------------------
// SETTINGS
// ------------------------------

function renderSettings() {
  $("#editWeek").innerHTML = program
    .map(
      (week, index) => `
    <option value="${index}">هفته ${index + 1}</option>
  `,
    )
    .join("");

  if (!program.length) {
    editingWeek = 0;
  } else {
    editingWeek = Math.min(editingWeek, program.length - 1);
  }

  $("#editWeek").value = program.length ? editingWeek : "";

  renderEditSessions();
}

function renderEditSessions() {
  const sessions = program[editingWeek] || [];

  $("#editSession").innerHTML = sessions
    .map(
      (session, index) => `
    <option value="${index}">
      ${escapeHTML(session.title)}
    </option>
  `,
    )
    .join("");

  if (!sessions.length) {
    editingSession = 0;
  } else {
    editingSession = Math.min(editingSession, sessions.length - 1);
  }

  $("#editSession").value = sessions.length ? editingSession : "";

  renderExerciseEditor();
}

function renderExerciseEditor() {
  const session = program[editingWeek]?.[editingSession];

  $("#sessionTitle").value = session?.title || "";

  $("#exerciseEditor").innerHTML = session?.tasks.length
    ? session.tasks
        .map(
          (task, index) => `
        <div class="exercise-item" data-exercise="${index}">
          <label>
            نام تمرین
            <input
              type="text"
              class="exercise-name"
              value="${escapeHTML(task.name)}"
            >
          </label>

          <label>
            توضیحات
            <textarea class="exercise-description">${escapeHTML(task.description)}</textarea>
          </label>

          <button
            class="danger-btn delete-exercise"
            data-index="${index}">
            حذف تمرین
          </button>
        </div>
      `,
        )
        .join("")
    : `<div class="empty-state">هنوز تمرینی اضافه نشده است.</div>`;

  document.querySelectorAll(".delete-exercise").forEach((button) => {
    button.addEventListener("click", () => {
      const session = program[editingWeek]?.[editingSession];
      if (!session) return;

      const index = Number(button.dataset.index);
      const task = session.tasks[index];

      if (task) delete progress[task.id];

      session.tasks.splice(index, 1);

      saveProgress();
      saveProgram();
      renderExerciseEditor();
      renderDashboard();
      renderProgram();
    });
  });
}

// ------------------------------
// SELECT EVENTS
// ------------------------------

$("#editWeek").addEventListener("change", () => {
  editingWeek = Number($("#editWeek").value);
  editingSession = 0;
  renderEditSessions();
});

$("#editSession").addEventListener("change", () => {
  editingSession = Number($("#editSession").value);
  renderExerciseEditor();
});

// ------------------------------
// ADD WEEK
// ------------------------------

function addWeek() {
  program.push([]);

  editingWeek = program.length - 1;
  selectedWeek = editingWeek;

  editingSession = 0;
  selectedSession = 0;

  saveProgram();

  renderSettings();
  renderProgram();
  renderDashboard();

  $("#settingsMessage").textContent = "هفته جدید ساخته شد.";
}

// ------------------------------
// DELETE WEEK
// ------------------------------

function deleteWeek() {
  if (!program[editingWeek]) return;

  if (!confirm("این هفته و تمام جلسات آن حذف شوند؟")) return;

  program[editingWeek].forEach((session) => {
    session.tasks.forEach((task) => {
      delete progress[task.id];
    });
  });

  program.splice(editingWeek, 1);

  editingWeek = Math.min(editingWeek, Math.max(program.length - 1, 0));
  selectedWeek = editingWeek;

  editingSession = 0;
  selectedSession = 0;

  saveProgram();
  saveProgress();

  renderSettings();
  renderProgram();
  renderDashboard();

  $("#settingsMessage").textContent = "هفته حذف شد.";
}

// ------------------------------
// ADD SESSION
// ------------------------------

$("#addSessionBtn").addEventListener("click", () => {
  if (!program[editingWeek]) {
    $("#settingsMessage").textContent = "ابتدا یک هفته بساز.";
    return;
  }

  if (program[editingWeek].length >= 5) {
    alert("داش بسته 5 جلسه این هفته تمرین کردی.برو یکم جق بزن");
    return;
  }

  const newSession = {
    id: createId(),
    title: `جلسه ${program[editingWeek].length + 1}`,
    tasks: [],
  };

  program[editingWeek].push(newSession);

  editingSession = program[editingWeek].length - 1;
  selectedWeek = editingWeek;
  selectedSession = editingSession;

  saveProgram();

  renderSettings();
  renderProgram();
  renderDashboard();

  $("#settingsMessage").textContent = "جلسه جدید ساخته شد.";
});

// ------------------------------
// DELETE SESSION
// ------------------------------

$("#deleteSessionBtn").addEventListener("click", () => {
  const session = program[editingWeek]?.[editingSession];

  if (!session) return;

  if (!confirm("این جلسه حذف شود؟")) return;

  session.tasks.forEach((task) => {
    delete progress[task.id];
  });

  program[editingWeek].splice(editingSession, 1);

  editingSession = 0;
  selectedWeek = editingWeek;
  selectedSession = 0;

  saveProgram();
  saveProgress();

  renderSettings();
  renderProgram();
  renderDashboard();

  $("#settingsMessage").textContent = "جلسه حذف شد.";
});

// ------------------------------
// ADD EXERCISE
// ------------------------------

$("#addExerciseBtn").addEventListener("click", () => {
  const session = program[editingWeek]?.[editingSession];

  if (!session) {
    $("#settingsMessage").textContent = "ابتدا یک جلسه بساز.";
    return;
  }

  session.tasks.push({
    id: createId(),
    name: "تمرین جدید",
    description: "",
  });

  saveProgram();
  renderExerciseEditor();
  renderProgram();
  renderDashboard();
});

// ------------------------------
// SAVE SESSION
// ------------------------------

$("#saveSessionBtn").addEventListener("click", () => {
  const session = program[editingWeek]?.[editingSession];

  if (!session) {
    $("#settingsMessage").textContent = "جلسه‌ای برای ذخیره وجود ندارد.";
    return;
  }

  session.title = $("#sessionTitle").value.trim() || "جلسه بدون عنوان";

  const exerciseItems = document.querySelectorAll(".exercise-item");

  exerciseItems.forEach((item, index) => {
    const task = session.tasks[index];
    if (!task) return;

    task.name = item.querySelector(".exercise-name").value.trim();
    task.description = item.querySelector(".exercise-description").value.trim();
  });

  saveProgram();

  renderSettings();
  renderProgram();
  renderDashboard();

  $("#settingsMessage").textContent = "تغییرات با موفقیت ذخیره شد.";
});

// ------------------------------
// RESET PROGRAM
// ------------------------------

$("#resetProgramBtn").addEventListener("click", () => {
  if (!confirm("تمام هفته‌ها، جلسات و پیشرفت‌ها حذف شوند؟")) return;

  program = [];
  progress = {};

  selectedWeek = 0;
  selectedSession = 0;
  editingWeek = 0;
  editingSession = 0;

  saveProgram();
  saveProgress();

  renderDashboard();
  renderProgram();
  renderSettings();

  $("#settingsMessage").textContent = "برنامه پاک شد.";
});

$("#addWeekBtn").addEventListener("click", addWeek);
$("#deleteWeekBtn").addEventListener("click", deleteWeek);

// ------------------------------
// INITIAL RENDER
// ------------------------------

renderDashboard();
renderProgram();
renderSettings();
