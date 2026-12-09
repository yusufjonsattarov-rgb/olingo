
// DEMO ADMIN LOGIN
// Haqiqiy loyihada server orqali autentifikatsiya qiling.

const ADMIN_LOGIN = "admin";
const ADMIN_PASSWORD = "12345";

function adminLogin() {
    let username = document.getElementById("adminUser").value;
    let password = document.getElementById("adminPass").value;

    if (username === ADMIN_LOGIN && password === ADMIN_PASSWORD) {
        sessionStorage.setItem("adminLoggedIn", "true");
        openAdmin();
    } else {
        document.getElementById("loginError").innerText =
            "Login yoki parol noto‘g‘ri!";
    }
}

function openAdmin() {
    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("adminPanel").classList.remove("hidden");

    updateDashboard();
}

if (sessionStorage.getItem("adminLoggedIn") === "true") {
    openAdmin();
}

// LOGOUT
function logout() {
    sessionStorage.removeItem("adminLoggedIn");
    location.reload();
}

// PAGE NAVIGATION
function showPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(page).classList.remove("hidden");

    let titles = {
        dashboard: "Dashboard",
        users: "Foydalanuvchilar",
        courses: "Kurslar",
        lessons: "Darslar",
        ranking: "Reyting",
        settings: "Sozlamalar"
    };

    document.getElementById("pageTitle").innerText = titles[page];

    if (page === "users") renderUsers();
    if (page === "courses") renderCourses();
    if (page === "lessons") renderLessons();
    if (page === "ranking") renderRanking();
}

// DATABASE HELPERS
function getData(key, fallback = []) {
    try {
        return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
        return fallback;
    }
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// USERS
function getUsers() {
    // Oldingi matematika loyihasidagi users bazasi
    return Object.values(getData("users", {}));
}

function updateDashboard() {
    let users = getUsers();
    let courses = getData("courses");
    let lessons = getData("lessons");

    let xp = users.reduce((sum, user) =>
        sum + (Number(user.xp || user.score) || 0), 0);

    document.getElementById("totalUsers").innerText = users.length;
    document.getElementById("totalCourses").innerText = courses.length;
    document.getElementById("totalLessons").innerText = lessons.length;
    document.getElementById("totalXP").innerText = xp;

    document.getElementById("recentUsers").innerHTML =
        users.slice(-5).reverse().map(user =>
            `<div class="item">
                <b>${escapeHTML(user.name)}</b>
                <span>${Number(user.xp || user.score) || 0} XP</span>
            </div>`
        ).join("") || "Hozircha foydalanuvchilar yo‘q.";
}

function renderUsers() {
    let search = document.getElementById("searchUser").value.toLowerCase();

    let users = getUsers().filter(user =>
        String(user.name).toLowerCase().includes(search)
    );

    document.getElementById("userTable").innerHTML =
        users.map(user => `
            <tr>
                <td>${escapeHTML(user.name)}</td>
                <td>${Number(user.age) || "-"}</td>
                <td>${Number(user.xp || user.score) || 0}</td>
                <td>
                    <button class="delete-btn"
                    onclick="deleteUser('${escapeHTML(user.name)}')">
                    O‘chirish
                    </button>
                </td>
            </tr>
        `).join("");
}

function deleteUser(name) {
    if (!confirm(name + " foydalanuvchisini o‘chirasizmi?")) return;

    let users = getData("users", {});
    delete users[name.toLowerCase()];

    saveData("users", users);
    renderUsers();
    updateDashboard();
}

// COURSES
function addCourse() {
    let name = document.getElementById("courseName").value.trim();
    let icon = document.getElementById("courseIcon").value.trim() || "📚";

    if (!name) return alert("Kurs nomini yozing!");

    let courses = getData("courses");

    courses.push({
        id: Date.now(),
        name,
        icon
    });

    saveData("courses", courses);

    document.getElementById("courseName").value = "";
    document.getElementById("courseIcon").value = "";

    renderCourses();
    updateDashboard();
}

function renderCourses() {
    let courses = getData("courses");

    document.getElementById("courseList").innerHTML =
        courses.map(course => `
            <div class="item">
                <b>${course.icon} ${escapeHTML(course.name)}</b>
                <button class="delete-btn"
                onclick="deleteCourse(${course.id})">O‘chirish</button>
            </div>
        `).join("") || "Kurslar mavjud emas.";
}

function deleteCourse(id) {
    saveData("courses", getData("courses").filter(c => c.id !== id));
    renderCourses();
    updateDashboard();
}

// LESSONS
function addLesson() {
    let name = document.getElementById("lessonName").value.trim();
    let course = document.getElementById("lessonCourse").value.trim();

    if (!name || !course) return alert("Ma'lumotlarni to‘ldiring!");

    let lessons = getData("lessons");

    lessons.push({
        id: Date.now(),
        name,
        course
    });

    saveData("lessons", lessons);

    document.getElementById("lessonName").value = "";
    document.getElementById("lessonCourse").value = "";

    renderLessons();
    updateDashboard();
}

function renderLessons() {
    let lessons = getData("lessons");

    document.getElementById("lessonList").innerHTML =
        lessons.map(lesson => `
            <div class="item">
                <span>
                    <b>${escapeHTML(lesson.name)}</b>
                    <br><small>${escapeHTML(lesson.course)}</small>
                </span>
                <button class="delete-btn"
                onclick="deleteLesson(${lesson.id})">O‘chirish</button>
            </div>
        `).join("") || "Darslar mavjud emas.";
}

function deleteLesson(id) {
    saveData("lessons", getData("lessons").filter(l => l.id !== id));
    renderLessons();
    updateDashboard();
}

// RANKING
function renderRanking() {
    let users = getUsers().sort((a, b) =>
        (Number(b.xp || b.score) || 0) -
        (Number(a.xp || a.score) || 0)
    );

    document.getElementById("rankingList").innerHTML =
        users.map((user, index) => `
            <div class="item">
                <b>${index + 1}. ${escapeHTML(user.name)}</b>
                <b>⭐ ${Number(user.xp || user.score) || 0} XP</b>
            </div>
        `).join("") || "Reyting hali bo‘sh.";
}

// SETTINGS
function saveSettings() {
    let name = document.getElementById("siteName").value.trim();

    if (!name) return;

    localStorage.setItem("siteName", name);

    document.getElementById("settingsMessage").innerText =
        "Sozlamalar saqlandi!";
}

// HTML TEXT PROTECTION
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}
;

