/********************************************
 * 0) GET SESSION ID FROM URL
 ********************************************/
const urlParams = new URLSearchParams(window.location.search);
const sessionId = urlParams.get("session");

if (!sessionId) {
  alert("No session selected. Please create or join a session first.");
  window.location.href = "student-dashboard.html";
}

/********************************************
 * 1) AUTH CHECK
 ********************************************/
auth.onAuthStateChanged(async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  const uid = user.uid;
  window.studentUid = uid;

  loadStudentData(uid);
  loadLectureLocation();
});

/********************************************
 * 2) LOAD STUDENT INFO
 ********************************************/
async function loadStudentData(uid) {
  try {
    const doc = await db.collection("students").doc(uid).get();

    if (!doc.exists) return alert("Student data not found.");

    const data = doc.data();

    document.querySelector(".user-name").textContent = data.name;
    document.getElementById("studentIdInput").value = uid;
    document.getElementById("studentIdInput").readOnly = true;

    document.querySelector(".user-avatar span").textContent = data.name
      .charAt(0)
      .toUpperCase();
  } catch (err) {
    console.error(err);
    alert("Error loading profile.");
  }
}

/********************************************
 * 3) FORMATTERS
 ********************************************/
function formatDate(dateObj) {
  return dateObj.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatTime(dateObj) {
  return dateObj.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/********************************************
 * 4) LOAD LECTURE LOCATION (FROM SESSION)
 ********************************************/
let lectureLat = null;
let lectureLng = null;
let allowedRadius = null;
let roomName = null;

async function loadLectureLocation() {
  try {
    const doc = await db.collection("sessions").doc(sessionId).get();

    if (!doc.exists) return;

    const data = doc.data().location;
    if (!data) return;

    lectureLat = Number(data.lat);
    lectureLng = Number(data.lng);
    allowedRadius = Number(data.radius);
    roomName = data.roomName || "Lecture Hall";
  } catch (err) {
    console.error(err);
  }
}

/********************************************
 * 5) ACCURATE LOCATION (Improved)
 ********************************************/
async function getAccurateLocation(attempt = 1) {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const accuracy = pos.coords.accuracy || 9999;

        if (accuracy <= 40 || attempt >= 3) {
          resolve(pos);
          return;
        }

        setTimeout(() => {
          resolve(getAccurateLocation(attempt + 1));
        }, 500);
      },
      (err) => {
        console.error("GPS ERROR:", err);
        resolve(null);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

/********************************************
 * 6) DISTANCE CALCULATION (Haversine)
 ********************************************/
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // نصف قطر الأرض بالمتر

  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // المسافة بالمتر
}

/********************************************
 * 7) CHECK IF ALREADY MARKED IN THIS SESSION
 ********************************************/
async function alreadyMarkedThisSession(uid) {
  const snapshot = await db
    .collection("attendance")
    .where("studentId", "==", uid)
    .where("sessionId", "==", sessionId)
    .limit(1)
    .get();

  return !snapshot.empty;
}

/********************************************
 * 8) HANDLE SUBMIT ✅ الجزء المُصحح
 ********************************************/
document
  .getElementById("attendanceForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const uid = window.studentUid;
    const btn = e.target.querySelector("button");

    btn.disabled = true;
    btn.classList.add("loading");

    await loadLectureLocation();

    // ✅ التأكد من وجود بيانات اللوكيشن
    if (
      lectureLat === null ||
      lectureLng === null ||
      allowedRadius === null ||
      isNaN(lectureLat) ||
      isNaN(lectureLng) ||
      isNaN(allowedRadius)
    ) {
      showErrorToast("Lecture location not set correctly.");
      btn.disabled = false;
      btn.classList.remove("loading");
      return;
    }

    if (await alreadyMarkedThisSession(uid)) {
      showErrorToast("You already marked attendance for this session!");
      btn.disabled = false;
      btn.classList.remove("loading");
      return;
    }

    if (!navigator.geolocation) {
      showErrorToast("Your device does not support location.");
      btn.disabled = false;
      btn.classList.remove("loading");
      return;
    }

    try {
      const pos = await getAccurateLocation();

      if (!pos) {
        throw new Error("Failed to get location");
      }

      const userLat = pos.coords.latitude;
      const userLng = pos.coords.longitude;
      const accuracy = pos.coords.accuracy || 9999;

      // ✅ حساب المسافة الصحيح
      const distance = calculateDistance(
        userLat,
        userLng,
        lectureLat,
        lectureLng
      );

      const now = new Date();
      const dateStr = formatDate(now);
      const todayStr = now.toDateString();
      const timeStr = formatTime(now);

      // ✅ الشرط المُصحح: نضيف margin صغير للدقة
      // لو الـ accuracy كويسة (أقل من 20 متر) نستخدم المسافة العادية
      // لو الـ accuracy وحشة نضيف نص الـ accuracy للمسافة
      const margin = accuracy <= 20 ? 0 : accuracy * 0.3;
      const effectiveDistance = distance + margin;

      const status = effectiveDistance <= allowedRadius ? "present" : "absent";

      await db.collection("attendance").add({
        studentId: uid,
        sessionId: sessionId,
        status,
        date: dateStr,
        dateString: todayStr,
        checkInTime: timeStr,
        distance: Math.round(distance),
        accuracy: Math.round(accuracy),
        effectiveDistance: Math.round(effectiveDistance),
        allowedRadius: allowedRadius,
        lat: userLat,
        lng: userLng,
        roomName: roomName || null,
        timestamp: now,
      });

      const studentRef = db.collection("students").doc(uid);

      if (status === "present") {
        await studentRef.update({
          attendanceCount: firebase.firestore.FieldValue.increment(1),
        });
      } else {
        await studentRef.update({
          absenceCount: firebase.firestore.FieldValue.increment(1),
        });
      }

      showResult(status, uid, dateStr, timeStr, distance);
    } catch (err) {
      console.error(err);
      showErrorToast("Location access denied or failed.");
    }

    btn.disabled = false;
    btn.classList.remove("loading");
  });

/********************************************
 * 9) RESULT VIEW
 ********************************************/
function showResult(status, uid, date, time, distance) {
  document.getElementById("formView").classList.add("hidden");
  document.getElementById("resultView").classList.remove("hidden");

  document.getElementById("resultStudentId").textContent = uid;
  document.getElementById("resultDate").textContent = date;
  document.getElementById("resultTime").textContent = time;

  const distanceRow = document.getElementById("distanceRow");
  const resultStatus = document.getElementById("resultStatus");

  if (status === "present") {
    resultStatus.innerHTML = `<span class="badge badge-success">Present ✓</span>`;
    distanceRow.classList.add("hidden");
    showSuccessToast("Attendance marked successfully!");
  } else {
    resultStatus.innerHTML = `<span class="badge badge-danger">Absent ✕</span>`;
    distanceRow.classList.remove("hidden");
    document.getElementById("resultDistance").textContent =
      Math.round(distance) + " meters";
    showErrorToast("You are outside the allowed area.");
  }
}

/********************************************
 * 10) TOASTS
 ********************************************/
function showSuccessToast(msg) {
  const toast = document.getElementById("successToast");
  toast.classList.remove("hidden");
  toast.querySelector("span").textContent = msg;
  setTimeout(() => toast.classList.add("hidden"), 4000);
}

function showErrorToast(msg) {
  const toast = document.getElementById("errorToast");
  toast.classList.remove("hidden");
  document.getElementById("errorToastMessage").textContent = msg;
  setTimeout(() => toast.classList.add("hidden"), 4000);
}

document.querySelectorAll(".toast-close").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.target.parentElement.classList.add("hidden");
  });
});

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

document.addEventListener("click", (e) => {
  const isClickInsideSidebar = sidebar.contains(e.target);
  const isClickOnToggle = menuToggle.contains(e.target);

  if (!isClickInsideSidebar && !isClickOnToggle) {
    sidebar.classList.remove("open");
  }
});

/********************************************
 * LOCATION GUIDE POPUP
 ********************************************/
// Show popup automatically on page load
window.addEventListener("DOMContentLoaded", () => {
  showLocationGuidePopup();

  // ✅ ربط الزرار بعد تحميل الصفحة
  const btn = document.querySelector(".location-popup-btn");
  if (btn) {
    btn.addEventListener("click", closeLocationPopup);
  }
});

function showLocationGuidePopup() {
  // Check if user has seen it before
  if (localStorage.getItem("locationGuideShown") === "true") {
    return; // Don't show again
  }

  const popup = document.getElementById("locationGuidePopup");
  if (popup) {
    popup.classList.remove("hidden");
  }
}

function closeLocationPopup() {
  const popup = document.getElementById("locationGuidePopup");
  const checkbox = document.getElementById("dontShowAgain");

  if (popup) {
    popup.classList.add("hidden");

    // If "Don't show again" is checked
    if (checkbox && checkbox.checked) {
      localStorage.setItem("locationGuideShown", "true");
    }
  }
}
