const form = document.getElementById("loginForm");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();

  if (!email || !password) {
    alert("Please fill all fields.");
    return;
  }

  try {
    // Login using Firebase Auth
    const userCredential = await auth.signInWithEmailAndPassword(
      email,
      password
    );
    const uid = userCredential.user.uid;

    // Check if user is a teacher
    const teacherDoc = await db.collection("teachers").doc(uid).get();

    if (teacherDoc.exists) {
      // Redirect teacher
      window.location.href = "teacher-dashboard.html";
      return;
    }

    // Check if user is a student
    const studentDoc = await db.collection("students").doc(uid).get();

    if (studentDoc.exists) {
      // Redirect student
      window.location.href = "student-dashboard.html";
      return;
    }

    // Neither student nor teacher
    alert("User not found in database.");
  } catch (error) {
    alert(error.message);
  }
});
