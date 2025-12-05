/********************************************
 * 1) AUTH CHECK — ALLOW TEACHERS ONLY
 ********************************************/
auth.onAuthStateChanged(async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  const teacherDoc = await db.collection("teachers").doc(user.uid).get();

  if (!teacherDoc.exists) {
    alert("Access denied! Teachers only.");
    window.location.href = "student-dashboard.html";
    return;
  }

  window.teacherUID = user.uid; // استخدمها عند إنشاء السيشن
});

/********************************************
 * 2) CREATE NEW SESSION
 ********************************************/
const btn = document.getElementById("createSessionBtn");

btn.addEventListener("click", async () => {
  btn.classList.add("loading");

  try {
    // 1) deactivate all previous sessions
    const oldSessions = await db
      .collection("sessions")
      .where("active", "==", true)
      .get();

    oldSessions.forEach((doc) => {
      doc.ref.update({ active: false });
    });

    // 2) create new session
    const sessionRef = await db.collection("sessions").add({
      createdAt: new Date(),
      active: true,
      teacherId: window.teacherUID,
      location: null, // يتم ملؤه لاحقاً
    });

    const sessionId = sessionRef.id;

    // 3) go set location
    window.location.href = `set-lecture.html?session=${sessionId}`;
  } catch (err) {
    console.error(err);
    showToast("Failed to create session", true);
  }

  btn.classList.remove("loading");
});

/********************************************
 * 3) TOAST
 ********************************************/
function showToast(message, isError = false) {
  const toast = document.getElementById("toastBox");
  toast.textContent = message;
  toast.classList.remove("hidden");
  toast.classList.toggle("error", isError);
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 2200);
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
