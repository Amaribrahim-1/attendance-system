// ========================
//  ROLE SWITCH LOGIC
// ========================

const studentTab = document.getElementById("studentTab");
const teacherTab = document.getElementById("teacherTab");

const studentForm = document.getElementById("studentForm");
const teacherForm = document.getElementById("teacherForm");

// Default role
let currentRole = "student";

// Switch to Student
studentTab.addEventListener("click", () => {
  studentTab.classList.add("active");
  teacherTab.classList.remove("active");

  studentForm.classList.remove("hidden");
  teacherForm.classList.add("hidden");

  currentRole = "student";
});

// Switch to Teacher
teacherTab.addEventListener("click", () => {
  teacherTab.classList.add("active");
  studentTab.classList.remove("active");

  teacherForm.classList.remove("hidden");
  studentForm.classList.add("hidden");

  currentRole = "teacher";
});

// ========================
//  REGISTER USER LOGIC
// ========================

const form = document.getElementById("registerForm");

// ثابت — كود المدرس الحقيقي:
const TEACHER_SECRET_CODE = "TEACHER123";

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  // const isStudent = studentTab.classList.contains("active");
  const isStudent = currentRole === "student";

  if (isStudent) {
    await registerStudent();
  } else {
    await registerTeacher();
  }
});

// ========================
//  REGISTER STUDENT
// ========================

async function registerStudent() {
  const name = document.getElementById("studentName").value.trim();
  const email = document.getElementById("studentEmail").value.trim();
  const studentClass = document.getElementById("studentClass").value.trim();
  const department = document.getElementById("studentDepartment").value.trim();
  const password = document.getElementById("studentPassword").value.trim();

  if (!name || !email || !studentClass || !department || !password) {
    alert("Please fill all student fields.");
    return;
  }

  try {
    // Create Auth User
    const userCredential = await auth.createUserWithEmailAndPassword(
      email,
      password
    );
    const uid = userCredential.user.uid;

    // Save in Firestore
    await db.collection("students").doc(uid).set({
      name,
      email,
      class: studentClass,
      department,
      attendanceCount: 0,
      absenceCount: 0,
      createdAt: new Date(),
    });

    window.location.href = "student-dashboard.html";
  } catch (error) {
    alert(error.message);
  }
}

// ========================
//  REGISTER TEACHER
// ========================

async function registerTeacher() {
  const name = document.getElementById("teacherName").value.trim();
  const email = document.getElementById("teacherEmail").value.trim();
  const subject = document.getElementById("teacherSubject").value.trim();
  const teacherCode = document.getElementById("teacherCode").value.trim();
  const password = document.getElementById("teacherPassword").value.trim();

  if (!name || !email || !subject || !teacherCode || !password) {
    alert("Please fill all teacher fields.");
    return;
  }

  // Validate teacher secret code
  if (teacherCode !== TEACHER_SECRET_CODE) {
    alert("Invalid teacher code.");
    return;
  }

  try {
    // Create Auth User
    const userCredential = await auth.createUserWithEmailAndPassword(
      email,
      password
    );
    const uid = userCredential.user.uid;

    // Save to Firestore
    await db.collection("teachers").doc(uid).set({
      name,
      email,
      subject,
      createdAt: new Date(),
    });

    window.location.href = "teacher-dashboard.html";
  } catch (error) {
    alert(error.message);
  }
}
