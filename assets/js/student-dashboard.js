// =========================
// AUTH CHECK
// =========================

auth.onAuthStateChanged(async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  const uid = user.uid;

  loadStudentData(uid);
  loadAttendanceHistory(uid); // ← NEW
});

// =========================
// LOAD STUDENT PROFILE
// =========================

async function loadStudentData(uid) {
  try {
    const doc = await db.collection("students").doc(uid).get();

    if (!doc.exists) {
      alert("Student data not found.");
      return;
    }

    const data = doc.data();

    // Update UI
    document.getElementById("studentNameTop").textContent = data.name;
    document.getElementById("studentProfileName").textContent = data.name;

    document.getElementById("studentProfileClass").textContent = `Class: ${
      data.class || "-"
    }`;
    document.getElementById("studentProfileDept").textContent = `Department: ${
      data.department || "-"
    }`;

    // Avatar (top + profile)
    const firstChar = data.name.charAt(0).toUpperCase();
    document.getElementById("profileAvatar").textContent = firstChar;
    document.getElementById("profileAvatarTop").textContent = firstChar;

    // Stats
    const present = data.attendanceCount || 0;
    const absent = data.absenceCount || 0;
    const late = data.lateCount || 0;
    const total = present + absent + late;

    document.getElementById("daysPresent").textContent = present;
    document.getElementById("daysAbsent").textContent = absent;
    document.getElementById("timesLate").textContent = late;
    document.getElementById("totalDays").textContent = total;

    // Attendance Rate
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;

    document.getElementById("attendanceRate").textContent = rate + "%";
    updateProgressCircle(rate);
  } catch (err) {
    console.error(err);
    console.log("Error loading student data");
  }
}

// =========================
// PROGRESS CIRCLE (SVG)
// =========================

function updateProgressCircle(rate) {
  const circle = document.getElementById("progressBar");
  const radius = circle.r.baseVal.value;
  const circumference = 2 * Math.PI * radius;

  const offset = circumference - (rate / 100) * circumference;

  circle.style.strokeDasharray = `${circumference} ${circumference}`;
  circle.style.strokeDashoffset = offset;
}

// =========================
// LOAD ATTENDANCE HISTORY (WITH SESSION ID)
// =========================

async function loadAttendanceHistory(uid) {
  try {
    const tableBody = document.getElementById("attendanceTableBody");
    tableBody.innerHTML = `<tr><td colspan="4">Loading...</td></tr>`;

    const snapshot = await db
      .collection("attendance")
      .where("studentId", "==", uid)
      .orderBy("timestamp", "desc") // مهم للترتيب
      .get();

    if (snapshot.empty) {
      tableBody.innerHTML = `<tr><td colspan="4">No attendance records yet.</td></tr>`;
      return;
    }

    let rows = "";

    snapshot.forEach((doc) => {
      const data = doc.data();

      const date = data.date || "-";
      const status = data.status || "-";
      const time = data.checkInTime || "-";
      const session = data.sessionId || "—";

      const badgeClass =
        status === "present"
          ? "badge-success"
          : status === "absent"
          ? "badge-danger"
          : "badge-warning";

      rows += `
        <tr>
          <td>${date}</td>
          <td><span class="badge ${badgeClass}">${status}</span></td>
          <td>${time}</td>
          <td class="hide-mobile">${session}</td>
        </tr>
      `;
    });

    tableBody.innerHTML = rows;
  } catch (err) {
    console.error(err);
    // alert();
    console.log("Error loading attendance history");
  }
}

// =========================
// LOGOUT
// =========================

document.getElementById("logoutBtn").addEventListener("click", () => {
  auth.signOut().then(() => {
    window.location.href = "login.html";
  });
});

// =========================
// MARK ATTENDANCE BUTTON
// =========================

document
  .querySelector(".mark-attendance-btn")
  .addEventListener("click", async () => {
    const sessionId = await getActiveSession();

    if (!sessionId) {
      alert("No active session available!");
      return;
    }

    window.location.href = `mark-attendance.html?session=${sessionId}`;
  });

document
  .querySelector("#mark-attendance-sidebar-btn")
  .addEventListener("click", async () => {
    const sessionId = await getActiveSession();

    if (!sessionId) {
      alert("No active session available!");
      return;
    }

    window.location.href = `mark-attendance.html?session=${sessionId}`;
  });

// =========================
// GET ACTIVE SESSION
// =========================

async function getActiveSession() {
  const snapshot = await db
    .collection("sessions")
    .where("active", "==", true)
    .orderBy("createdAt", "desc")
    .limit(1)
    .get();

  if (snapshot.empty) return null;

  return snapshot.docs[0].id;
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
