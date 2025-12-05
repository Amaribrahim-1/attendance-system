// config.js
export const CONFIG = {
  COURSE: {
    id: "SE101",
    name: "Software Engineering",
    code: "SE101",
    teacher: "Dr. Reda Mabrouk",
    building: "Building A",
    room: "Room 301",
    semester: "Fall 2025",
  },

  // هنحط الموقع هنا لما المدرس يسيّبه
  LECTURE_LOCATION: {
    latitude: null, // ← هيبقى dynamic
    longitude: null, // ← هيبقى dynamic
    radius: 100, // meters
    name: "Building A, Room 301",
  },

  MIN_PASSWORD_LENGTH: 6,

  REDIRECTS: {
    student: "student-dashboard.html",
    teacher: "teacher-dashboard.html",
    admin: "admin-dashboard.html",
  },
};
