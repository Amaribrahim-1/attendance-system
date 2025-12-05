/********************************************
 * 0) Get Session ID From URL
 ********************************************/
const urlParams = new URLSearchParams(window.location.search);
const sessionId = urlParams.get("session");

if (!sessionId) {
  alert("No session selected. Please create a session first.");
  window.location.href = "teacher-dashboard.html";
  throw new Error("Missing session ID");
}

/********************************************
 * 1) AUTH CHECK + Prevent Students
 ********************************************/
auth.onAuthStateChanged(async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  const teacherDoc = await db.collection("teachers").doc(user.uid).get();

  if (!teacherDoc.exists) {
    alert("Access denied. Teachers only.");
    window.location.href = "student-dashboard.html";
    return;
  }

  loadExistingLocation();
});

/********************************************
 * DOM ELEMENTS
 ********************************************/
const latInput = document.getElementById("latInput");
const lngInput = document.getElementById("lngInput");
const radiusInput = document.getElementById("radiusInput");
const roomNameInput = document.getElementById("roomNameInput");

const getLocationBtn = document.getElementById("getLocationBtn");
const saveBtn = document.getElementById("saveBtn");
const form = document.getElementById("setLocationForm");

/********************************************
 * 2) LOAD EXISTING LOCATION FROM SESSION
 ********************************************/
async function loadExistingLocation() {
  try {
    const doc = await db.collection("sessions").doc(sessionId).get();

    if (!doc.exists) return;

    const session = doc.data();
    if (!session.location) return;

    latInput.value = session.location.lat ?? "";
    lngInput.value = session.location.lng ?? "";
    radiusInput.value = session.location.radius ?? "";
    roomNameInput.value = session.location.roomName ?? "";
  } catch (err) {
    console.error(err);
    showToast("Failed to load existing location.", true);
  }
}

/********************************************
 * 3) ACCURATE LOCATION (with retries)
 ********************************************/
async function getAccurateLocation(attempt = 1) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // 30m accuracy OR after 3 attempts → accept
        if (pos.coords.accuracy <= 30 || attempt >= 3) {
          resolve(pos);
        } else {
          resolve(getAccurateLocation(attempt + 1));
        }
      },
      reject,
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

/********************************************
 * 4) DETECT CURRENT LOCATION
 ********************************************/
getLocationBtn.addEventListener("click", async () => {
  if (!navigator.geolocation)
    return showToast("Your device does not support GPS.", true);

  getLocationBtn.classList.add("loading");

  try {
    const pos = await getAccurateLocation();
    latInput.value = pos.coords.latitude.toFixed(7);
    lngInput.value = pos.coords.longitude.toFixed(7);

    showToast("Location detected successfully!");
  } catch (err) {
    console.error(err);
    showToast("Location access denied.", true);
  }

  getLocationBtn.classList.remove("loading");
});

/********************************************
 * 5) SAVE LOCATION (Inside SESSION Document)
 ********************************************/
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const lat = latInput.value.trim();
  const lng = lngInput.value.trim();
  const radius = radiusInput.value.trim();
  const room = roomNameInput.value.trim() || "Lecture Hall";

  // ✅ Validation محسّن
  if (!lat || !lng || !radius) {
    return showToast("Please fill all required fields.", true);
  }

  const latNum = Number(lat);
  const lngNum = Number(lng);
  const radiusNum = Number(radius);

  // ✅ التأكد من صحة البيانات
  if (isNaN(latNum) || latNum < -90 || latNum > 90) {
    return showToast("Invalid latitude. Must be between -90 and 90.", true);
  }

  if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
    return showToast("Invalid longitude. Must be between -180 and 180.", true);
  }

  if (isNaN(radiusNum) || radiusNum <= 0) {
    return showToast("Radius must be a positive number.", true);
  }

  saveBtn.classList.add("loading");

  try {
    await db
      .collection("sessions")
      .doc(sessionId)
      .set(
        {
          location: {
            lat: latNum,
            lng: lngNum,
            radius: radiusNum,
            roomName: room,
            lastUpdated: new Date(),
          },
        },
        { merge: true }
      );

    showToast("Lecture location saved successfully!");
  } catch (err) {
    console.error(err);
    showToast("Failed to save location.", true);
  }

  saveBtn.classList.remove("loading");
});

/********************************************
 * 6) TOAST SYSTEM
 ********************************************/
function showToast(message, isError = false) {
  const toast = document.getElementById("toastBox");

  toast.textContent = message;
  toast.classList.remove("hidden", "error");

  if (isError) toast.classList.add("error");

  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.classList.add("hidden"), 300);
  }, 2500);
}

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
