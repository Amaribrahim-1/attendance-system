// نفترض إن firebase-config.js عامل:
/// const app = firebase.initializeApp(firebaseConfig);
/// const auth = firebase.auth();
/// const db = firebase.firestore();

// =========================
// 1) AUTH + LOAD TEACHER
// =========================

auth.onAuthStateChanged(async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  try {
    const doc = await db.collection("teachers").doc(user.uid).get();

    // لو مش مدرّس رجعه للطالب (احتياط)
    if (!doc.exists) {
      window.location.href = "student-dashboard.html";
      return;
    }

    const data = doc.data();
    setupTeacherUI(data);
    loadStatsAndStudents();
  } catch (err) {
    console.error("Error loading teacher:", err);
    alert("Failed to load teacher data.");
  }
});

// =========================
// 2) SETUP TEACHER UI
// =========================

function setupTeacherUI(teacher) {
  const name = teacher.name || "Teacher";
  const email = teacher.email || "";
  const subject = teacher.subject || teacher.teacherSubject || "N/A";

  // الاسم فوق
  document.getElementById("teacherNameTop").textContent = name;

  // كارت البروفايل
  document.getElementById("teacherName").textContent = name;
  document.getElementById("teacherEmail").textContent = email;
  document.getElementById("teacherSubject").textContent = subject;

  // أول حرفين من الاسم
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

  document
    .getElementById("teacherAvatarTop")
    .querySelector("span").textContent = initials;
  document
    .getElementById("teacherAvatarProfile")
    .querySelector("span").textContent = initials;
}

// =========================
// 3) LOAD STATS + STUDENTS
// =========================

async function loadStatsAndStudents() {
  try {
    const studentsSnap = await db.collection("students").get();

    const totalStudents = studentsSnap.size;
    document.getElementById("totalStudentsStat").textContent = totalStudents;

    let totalPresentDays = 0;
    let totalAbsentDays = 0;

    const studentsData = [];

    studentsSnap.forEach((doc) => {
      const d = doc.data();
      const present = d.attendanceCount || 0;
      const absent = d.absenceCount || 0;
      const total = present + absent;
      const attendancePercent =
        total > 0 ? Math.round((present / total) * 100) : 0;

      totalPresentDays += present;
      totalAbsentDays += absent;

      studentsData.push({
        id: doc.id,
        name: d.name || "Unnamed",
        present,
        absent,
        attendancePercent,
      });
    });

    // Attendance rate overall
    const allDays = totalPresentDays + totalAbsentDays;
    const overallRate =
      allDays > 0 ? Math.round((totalPresentDays / allDays) * 100) : 0;

    updateAttendanceRate(overallRate);

    // =======================
    // Today's stats
    // =======================
    const todayString = new Date().toDateString();

    const todayPresentSnap = await db
      .collection("attendance")
      .where("dateString", "==", todayString)
      .where("status", "==", "present")
      .get();

    const todayAbsentSnap = await db
      .collection("attendance")
      .where("dateString", "==", todayString)
      .where("status", "==", "absent")
      .get();

    const todayPresentCount = todayPresentSnap.size;
    const todayAbsentCount = todayAbsentSnap.size;

    const todayPercent =
      totalStudents > 0
        ? Math.round((todayPresentCount / totalStudents) * 100)
        : 0;

    document.getElementById(
      "todayAttendancePercent"
    ).textContent = `${todayPercent}%`;
    document.getElementById("absentTodayStat").textContent = todayAbsentCount;

    // =======================
    // Need warnings (>=3 غياب)
    // =======================
    const warningsSnap = await db
      .collection("students")
      .where("absenceCount", ">=", 3)
      .get();

    const warningsCount = warningsSnap.size;
    document.getElementById("warningsStat").textContent = warningsCount;

    if (warningsCount > 0) {
      const banner = document.getElementById("attentionBanner");
      const text = document.getElementById("attentionText");
      banner.style.display = "block";
      text.textContent = `${warningsCount} student(s) have 3 or more absences and may need warnings.`;
    }

    // =======================
    // Build table
    // =======================
    buildStudentsTable(studentsData);
    setupSearch(studentsData);
  } catch (err) {
    console.error("Error loading stats:", err);
    alert("Failed to load dashboard data.");
  }
}

// =========================
// 4) UPDATE ATTENDANCE RING
// =========================

function updateAttendanceRate(rate) {
  const valueEl = document.getElementById("attendanceRateValue");
  valueEl.textContent = `${rate}%`;

  const circle = document.getElementById("attendanceRing");
  const radius = circle.r.baseVal.value; // 60
  const circumference = 2 * Math.PI * radius;

  circle.style.strokeDasharray = `${circumference}`;
  const offset = circumference - (rate / 100) * circumference;
  circle.style.strokeDashoffset = offset;
}

// =========================
// 5) BUILD TABLE
// =========================

function buildStudentsTable(students) {
  const tbody = document.getElementById("studentsTableBody");
  tbody.innerHTML = "";

  students.forEach((s) => {
    const tr = document.createElement("tr");

    // اسم الطالب
    const tdName = document.createElement("td");
    tdName.textContent = s.name;

    // ID
    const tdId = document.createElement("td");
    tdId.textContent = s.id;
    tdId.classList.add("hide-mobile");

    // Status (Warnings)
    const tdStatus = document.createElement("td");
    if (s.absent >= 3) {
      tdStatus.innerHTML =
        '<span class="badge badge-warning">Needs warning</span>';
    } else {
      tdStatus.textContent = "-";
    }

    // Present
    const tdPresent = document.createElement("td");
    tdPresent.textContent = s.present;

    // Absent
    const tdAbsent = document.createElement("td");
    tdAbsent.textContent = s.absent;

    // %
    const tdPercent = document.createElement("td");
    tdPercent.textContent = `${s.attendancePercent}%`;
    tdPercent.classList.add("hide-mobile");

    tr.appendChild(tdName);
    tr.appendChild(tdId);
    // tr.appendChild(tdStatus);
    tr.appendChild(tdPresent);
    tr.appendChild(tdAbsent);
    tr.appendChild(tdPercent);

    tbody.appendChild(tr);
  });
}

// =========================
// 6) SEARCH FILTER
// =========================

function setupSearch(students) {
  const input = document.getElementById("studentSearchInput");
  input.addEventListener("input", () => {
    const q = input.value.toLowerCase().trim();
    const filtered = students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
    );
    buildStudentsTable(filtered);
  });
}

// =========================
// 7) LOGOUT
// =========================

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", (e) => {
    e.preventDefault();
    auth.signOut().then(() => {
      window.location.href = "index.html";
    });
  });
}

// =========================
//  SIDEBAR TOGGLE (MOBILE)
// =========================
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.querySelector(".sidebar");

if (menuToggle && sidebar) {
  menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });
}

// غلق السايد بار عند الضغط خارجها
document.addEventListener("click", (e) => {
  const isClickInsideSidebar = sidebar.contains(e.target);
  const isClickOnToggle = menuToggle.contains(e.target);

  if (!isClickInsideSidebar && !isClickOnToggle) {
    sidebar.classList.remove("open");
  }
});

// =========================
// SEARCH FILTER
// =========================
const searchInput = document.getElementById("searchInput");

if (searchInput) {
  searchInput.addEventListener("input", () => {
    const value = searchInput.value.toLowerCase();
    const rows = document.querySelectorAll("#attendanceTableBody tr");

    rows.forEach((row) => {
      const text = row.textContent.toLowerCase();
      row.style.display = text.includes(value) ? "" : "none";
    });
  });
}
