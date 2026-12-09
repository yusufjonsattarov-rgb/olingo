// ---------- Ma'lumotlar ----------
const LESSONS = [
  { title: "Salomlashish", icon: "👋", words: [
    ["Hello", "Salom"], ["Goodbye", "Xayr"], ["Thank you", "Rahmat"],
    ["Please", "Iltimos"], ["Good morning", "Xayrli tong"], ["Sorry", "Kechirasiz"] ] },
  { title: "Oziq-ovqat", icon: "🍎", words: [
    ["Apple", "Olma"], ["Bread", "Non"], ["Water", "Suv"],
    ["Milk", "Sut"], ["Rice", "Guruch"], ["Tea", "Choy"] ] },
  { title: "Hayvonlar", icon: "🐱", words: [
    ["Cat", "Mushuk"], ["Dog", "It"], ["Horse", "Ot"],
    ["Bird", "Qush"], ["Fish", "Baliq"], ["Cow", "Sigir"] ] },
  { title: "Ranglar", icon: "🎨", words: [
    ["Red", "Qizil"], ["Blue", "Ko'k"], ["Green", "Yashil"],
    ["Yellow", "Sariq"], ["White", "Oq"], ["Black", "Qora"] ] },
  { title: "Raqamlar", icon: "🔢", words: [
    ["One", "Bir"], ["Two", "Ikki"], ["Three", "Uch"],
    ["Four", "To'rt"], ["Five", "Besh"], ["Ten", "O'n"] ] },
];

// ---------- Holat (localStorage bilan saqlanadi) ----------
let state = { xp: 0, streak: 0, lastDay: "", unlocked: 1, done: [], weekXp: 0, week: "", bots: [], started: false, leads: [], users: {}, user: null, theme: "auto", daily: null };
try {
  const saved = JSON.parse(localStorage.getItem("tilchi"));
  if (saved) state = { ...state, ...saved };
} catch (e) {}
const save = () => { try { localStorage.setItem("tilchi", JSON.stringify(state)); } catch (e) {} };

let hearts = 5, qIndex = 0, questions = [], currentLesson = 0, selected = null, answered = false, correctCount = 0;

// ---------- Yordamchi ----------
const $ = (id) => document.getElementById(id);
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $(id).classList.add("active");
  $("feedback").style.display = id === "lesson" ? "flex" : "none";
  $("tabs").style.display = ["home", "league", "settings"].includes(id) ? "flex" : "none";
  $("topbar").style.display = id === "landing" || id === "auth" ? "none" : "flex";
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.screen === id));
  document.body.classList.toggle("has-nav", ["home", "league", "settings"].includes(id));
  if (id === "league") renderLeague();
  if (id === "settings") renderSettings();
}
function updateStats() {
  $("xp").textContent = state.xp;
  $("streak").textContent = state.streak;
  $("hearts").textContent = hearts;
  $("dStreak").textContent = state.streak;
  $("dXp").textContent = state.xp;
  $("dHearts").textContent = hearts;
  renderUser();
}

// ---------- Kunlik seriya ----------
function touchStreak() {
  const today = new Date().toDateString();
  if (state.lastDay === today) return;
  const yesterday = new Date(Date.now() - 864e5).toDateString();
  state.streak = state.lastDay === yesterday ? state.streak + 1 : 1;
  state.lastDay = today;
  save();
}

// ---------- Yo'l ----------
function renderPath() {
  const path = $("path");
  path.innerHTML = "";
  LESSONS.forEach((l, i) => {
    const wrap = document.createElement("div");
    wrap.className = "node-wrap";
    const btn = document.createElement("button");
    const locked = i >= state.unlocked;
    btn.className = "node" + (state.done.includes(i) ? " done" : "") + (locked ? " locked" : "");
    btn.textContent = locked ? "🔒" : l.icon;
    btn.disabled = locked;
    btn.onclick = () => startLesson(i);
    const label = document.createElement("div");
    label.className = "node-label";
    label.textContent = l.title;
    const isCurrent = !locked && !state.done.includes(i) && LESSONS.findIndex((_, k) => k < state.unlocked && !state.done.includes(k)) === i;
    if (isCurrent) {
      const bub = document.createElement("div");
      bub.className = "start-bubble";
      bub.textContent = "BOSHLASH";
      wrap.append(bub);
    }
    wrap.append(btn, label);
    path.append(wrap);
  });
  updateStats();
  renderDash();
}

// ---------- Dars ----------
function buildQuestions(lessonIdx) {
  const words = LESSONS[lessonIdx].words;
  return shuffle(words).map((pair) => {
    const toUz = Math.random() < 0.5; // ingliz -> o'zbek yoki aksincha
    const [en, uz] = pair;
    const answer = toUz ? uz : en;
    const pool = words.map((w) => (toUz ? w[1] : w[0])).filter((x) => x !== answer);
    return {
      prompt: toUz ? "Bu so'zni tarjima qiling" : "Inglizcha qanday aytiladi?",
      word: toUz ? en : uz,
      answer,
      options: shuffle([answer, ...shuffle(pool).slice(0, 3)]),
    };
  });
}

function startLesson(i) {
  currentLesson = i; hearts = 5; qIndex = 0; correctCount = 0;
  questions = buildQuestions(i);
  show("lesson");
  showQuestion();
}

function showQuestion() {
  const q = questions[qIndex];
  selected = null; answered = false;
  $("prompt").textContent = q.prompt;
  $("word").textContent = q.word;
  $("bar").style.width = (qIndex / questions.length) * 100 + "%";
  const fb = $("feedback");
  fb.className = "feedback";
  $("fbTitle").textContent = ""; $("fbText").textContent = "";
  const btn = $("checkBtn");
  btn.textContent = "Tekshirish"; btn.disabled = true;

  const box = $("options");
  box.innerHTML = "";
  q.options.forEach((opt) => {
    const b = document.createElement("button");
    b.className = "option";
    b.textContent = opt;
    b.onclick = () => {
      if (answered) return;
      document.querySelectorAll(".option").forEach((o) => o.classList.remove("selected"));
      b.classList.add("selected");
      selected = opt;
      btn.disabled = false;
    };
    box.append(b);
  });
  updateStats();
}

function check() {
  const q = questions[qIndex];
  if (!answered) {
    answered = true;
    const ok = selected === q.answer;
    document.querySelectorAll(".option").forEach((o) => {
      o.disabled = true;
      if (o.textContent === q.answer) o.classList.add("correct");
      else if (o.textContent === selected) o.classList.add("wrong");
    });
    const fb = $("feedback");
    if (ok) {
      correctCount++; state.xp += 10; state.weekXp += 10; ensureDaily(); state.daily.xp += 10; state.daily.correct++;
      fb.classList.add("ok");
      $("fbTitle").textContent = "To'g'ri!";
      $("fbText").textContent = "+10 ball";
    } else {
      hearts--;
      fb.classList.add("bad");
      $("fbTitle").textContent = "Noto'g'ri";
      $("fbText").textContent = "To'g'ri javob: " + q.answer;
      // xato savolni oxiriga qaytaramiz
      questions.push(q);
    }
    save(); updateStats();
    $("checkBtn").textContent = "Davom etish";
    return;
  }
  // keyingi savol
  if (hearts <= 0) return finish(false);
  qIndex++;
  if (qIndex >= questions.length) return finish(true);
  showQuestion();
}

function finish(won) {
  show("result");
  if (won) {
    touchStreak();
    ensureDaily(); state.daily.lessons++;
    if (!state.done.includes(currentLesson)) state.done.push(currentLesson);
    state.unlocked = Math.max(state.unlocked, Math.min(currentLesson + 2, LESSONS.length));
    save();
    $("resultEmoji").textContent = "🎉";
    $("resultTitle").textContent = "Dars tugadi!";
    $("resultText").textContent = `${correctCount} ta to'g'ri javob. Jami ball: ${state.xp}`;
  } else {
    $("resultEmoji").textContent = "💔";
    $("resultTitle").textContent = "Jonlar tugadi";
    $("resultText").textContent = "Qaytadan urinib ko'ring!";
  }
}

// ---------- Hodisalar ----------
$("checkBtn").onclick = check;
$("closeBtn").onclick = () => { renderPath(); show("home"); };
$("homeBtn").onclick = () => { renderPath(); show("home"); };
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && $("lesson").classList.contains("active") && !$("checkBtn").disabled) check();
});

// ---------- Liga ----------
const LEAGUES = [["🥉", "Bronza liga"], ["🥈", "Kumush liga"], ["🥇", "Oltin liga"], ["💎", "Olmos liga"]];
const BOT_NAMES = ["Aziz", "Madina", "Jasur", "Dilnoza", "Sardor", "Malika", "Bobur", "Zilola",
  "Otabek", "Nigora", "Sherzod", "Kamola", "Davron", "Feruza", "Rustam", "Laylo", "Javohir", "Shahnoza"];
const BOT_ICONS = ["🦊", "🐼", "🦁", "🐯", "🐸", "🦉", "🐧", "🐵", "🐙", "🦄"];

function weekStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // dushanba
  return d;
}

function ensureWeek() {
  const key = weekStart().toDateString();
  if (state.week === key && state.bots.length) return;
  // Yangi hafta: oldingi natijaga qarab liga o'zgaradi
  if (state.week && state.rank !== undefined) {
    const before = state.league || 0;
    if (state.rank <= 5) state.league = Math.min(before + 1, LEAGUES.length - 1);
    else if (state.rank > 10) state.league = Math.max(before - 1, 0);
    const after = state.league || 0;
    state.lastResult = after > before ? "up" : after < before ? "down" : "stay";
    state.lastRank = state.rank;
  }
  state.week = key;
  state.weekXp = 0;
  state.bots = shuffle(BOT_NAMES).slice(0, 14).map((name, i) => ({
    name, icon: BOT_ICONS[i % BOT_ICONS.length], target: 80 + Math.floor(Math.random() * 520),
  }));
  save();
}

function botXp(bot) {
  // Bot ballari hafta davomida asta-sekin o'sadi
  const passed = Math.min((Date.now() - weekStart().getTime()) / (7 * 864e5), 1);
  return Math.round(bot.target * passed);
}

function renderLeague() {
  ensureWeek();
  const cur = state.league || 0;

  // Ligalar yo'li
  const tiers = $("tiers");
  tiers.innerHTML = "";
  LEAGUES.forEach((lg, i) => {
    const d = document.createElement("div");
    d.className = "tier" + (i === cur ? " cur" : i > cur ? " locked" : "");
    d.textContent = lg[0];
    d.title = lg[1];
    tiers.append(d);
  });
  $("leagueName").textContent = LEAGUES[cur][1];
  $("leagueSub").textContent = cur === LEAGUES.length - 1
    ? "Siz eng yuqori ligadasiz. Joyingizni saqlab qoling!"
    : "Top 5 ga kirib, keyingi ligaga chiqing";
  const left = weekStart().getTime() + 7 * 864e5 - Date.now();
  const days = Math.floor(left / 864e5), hours = Math.floor((left % 864e5) / 36e5);
  $("leagueTimer").textContent = `⏰ ${days} kun ${hours} soat qoldi`;

  // O'tgan hafta natijasi
  const bn = $("leagueBanner");
  const texts = {
    up: `🎉 O‘tgan hafta ${state.lastRank}-o‘rin! Siz yuqori ligaga ko‘tarildingiz.`,
    down: `O‘tgan hafta ${state.lastRank}-o‘rin. Siz pastki ligaga tushdingiz.`,
    stay: `O‘tgan hafta ${state.lastRank}-o‘rin. Siz o‘z ligangizda qoldingiz.`,
  };
  bn.hidden = !state.lastResult;
  if (state.lastResult) { bn.className = "league-banner " + state.lastResult; bn.textContent = texts[state.lastResult]; }

  // Reyting
  const me = state.user ? state.users[state.user] : null;
  const players = [
    ...state.bots.map((b) => ({ name: b.name, icon: b.icon, xp: botXp(b), me: false })),
    { name: state.user || "Siz", icon: "😎", avatar: me && me.avatar, xp: state.weekXp, me: true },
  ].sort((a, b) => b.xp - a.xp || (b.me ? 1 : -1));

  state.rank = players.findIndex((p) => p.me) + 1;
  save();

  const board = $("board");
  board.innerHTML = "";
  const zone = (cls, text) => {
    const z = document.createElement("li");
    z.className = "zone-line " + cls;
    z.textContent = text;
    board.append(z);
  };
  const medals = ["🥇", "🥈", "🥉"];
  if (cur < LEAGUES.length - 1) zone("up", "⬆ Yuqoriga chiqish zonasi");
  players.forEach((p, i) => {
    if (cur > 0 && i === players.length - 5) zone("down", "⬇ Pastga tushish zonasi");
    const li = document.createElement("li");
    const inUp = i < 5 && cur < LEAGUES.length - 1, inDown = cur > 0 && i >= players.length - 5;
    li.className = "row" + (p.me ? " me" : "") + (inUp ? " up" : inDown ? " down" : "");
    li.innerHTML = '<span class="rank"></span><span class="avatar"></span><span class="name"></span><span class="pts"></span>';
    const rk = li.querySelector(".rank");
    rk.textContent = i < 3 ? medals[i] : i + 1;
    if (i < 3) rk.classList.add("medal");
    const av = li.querySelector(".avatar");
    if (p.avatar) av.style.backgroundImage = `url(${p.avatar})`; else av.textContent = p.icon;
    li.querySelector(".name").textContent = p.name;
    li.querySelector(".pts").textContent = p.xp + " ball";
    board.append(li);
  });
  $("leagueHint").textContent = state.weekXp === 0
    ? "Reytingda ko‘tarilish uchun dars tugating — har to‘g‘ri javob 10 ball beradi."
    : `Siz hozir ${state.rank}-o‘rindasiz.`;
}

// ---------- Boshlash ----------
document.querySelectorAll(".tab").forEach((t) => {
  t.onclick = () => { if (t.dataset.screen === "home") renderPath(); show(t.dataset.screen); };
});
// ---------- Kirish / Ro'yxatdan o'tish ----------
// Diqqat: bu faqat brauzerda ishlaydi (localStorage). Haqiqiy hisoblar uchun server kerak.
let authMode = "register", avatarData = "";

async function hashPass(p) {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("tilchi:" + p));
    return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    let h = 5381; for (const ch of "tilchi:" + p) h = ((h << 5) + h + ch.charCodeAt(0)) | 0;
    return "f" + h;
  }
}

function setAuthMode(mode) {
  authMode = mode;
  const reg = mode === "register";
  document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  $("avatarField").style.display = reg ? "flex" : "none";
  $("pass2Field").style.display = reg ? "block" : "none";
  $("authTitle").innerHTML = reg ? "Yangi tilni o‘rganish — <span>oson.</span>" : "Qaytganingiz bilan <span>xush kelibsiz.</span>";
  $("authSubmit").textContent = reg ? "Hisob yaratish" : "Kirish";
  $("authPass").autocomplete = reg ? "new-password" : "current-password";
  $("authErr").textContent = "";
}

function updateAvatarPreview() {
  const p = $("avatarPreview");
  if (avatarData) { p.style.backgroundImage = `url(${avatarData})`; p.textContent = ""; }
  else { p.style.backgroundImage = ""; p.textContent = ($("authUser").value.trim()[0] || "U").toUpperCase(); }
}

function renderUser() {
  const chip = $("userChip");
  if (!state.user) { chip.className = "user-chip"; chip.innerHTML = ""; return; }
  const u = state.users[state.user] || {};
  chip.className = "user-chip on";
  chip.innerHTML = '<span class="mini"></span><b></b><button type="button">Chiqish</button>';
  const mini = chip.querySelector(".mini");
  if (u.avatar) mini.style.backgroundImage = `url(${u.avatar})`; else mini.textContent = state.user[0].toUpperCase();
  chip.querySelector("b").textContent = state.user;
  chip.querySelector("button").onclick = () => logout();
  chip.querySelector(".mini").onclick = chip.querySelector("b").onclick = () => show("settings");
}

document.querySelectorAll(".seg-btn").forEach((b) => { b.onclick = () => setAuthMode(b.dataset.mode); });
$("authUser").oninput = () => { if (!avatarData) updateAvatarPreview(); };
$("guestBtn").onclick = () => { state.started = true; save(); renderPath(); show("home"); };

$("authFile").onchange = (e) => {
  const f = e.target.files[0];
  const err = $("authErr");
  err.textContent = "";
  if (!f) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) { err.textContent = "Faqat PNG, JPG yoki WEBP rasm tanlang."; e.target.value = ""; return; }
  if (f.size > 5 * 1024 * 1024) { err.textContent = "Rasm 5 MB dan katta bo‘lmasin."; e.target.value = ""; return; }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      // 128x128 ga kichraytiramiz, shunda localStorage'ga sig'adi
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const side = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
      avatarData = c.toDataURL("image/jpeg", 0.85);
      updateAvatarPreview();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(f);
};

$("authForm").onsubmit = async (e) => {
  e.preventDefault();
  const err = $("authErr");
  const name = $("authUser").value.trim().toLowerCase();
  const pass = $("authPass").value;
  err.textContent = "";
  if (!/^[a-z0-9_.]{3,20}$/.test(name)) { err.textContent = "Nom 3–20 ta belgi: harf, raqam, _ yoki nuqta."; return; }
  if (pass.length < 6) { err.textContent = "Parol kamida 6 ta belgi bo‘lsin."; return; }
  const hash = await hashPass(pass);

  if (authMode === "register") {
    if (pass !== $("authPass2").value) { err.textContent = "Parollar bir xil emas."; return; }
    if (state.users[name]) { err.textContent = "Bu nom band. Boshqa nom tanlang."; return; }
    state.users[name] = { hash, avatar: avatarData };
  } else {
    if (!state.users[name] || state.users[name].hash !== hash) { err.textContent = "Nom yoki parol noto‘g‘ri."; return; }
  }
  state.user = name; state.started = true; save();
  $("authForm").reset(); avatarData = ""; updateAvatarPreview();
  renderPath(); show("home");
};

// ---------- Sozlamalar ----------
function applyTheme() {
  const t = state.theme || "auto";
  if (t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
}

function logout() { state.user = null; save(); setAuthMode("login"); show("auth"); }

function setMsg(el, text, ok) { el.textContent = text; el.className = "set-msg " + (ok ? "ok" : "bad"); }

function renderSettings() {
  const u = state.user ? state.users[state.user] : null;
  const av = $("setAvatar");
  if (u && u.avatar) { av.style.backgroundImage = `url(${u.avatar})`; av.textContent = ""; }
  else { av.style.backgroundImage = ""; av.textContent = (state.user || "M")[0].toUpperCase(); }
  $("setName").textContent = state.user || "Mehmon";
  const lg = LEAGUES[state.league || 0];
  $("setMeta").textContent = `⭐ ${state.xp} ball · 🔥 ${state.streak} kun · ${lg[0]} ${lg[1]}`;
  $("guestBox").style.display = state.user ? "none" : "block";
  $("accBox").style.display = state.user ? "block" : "none";
  $("logoutBtn").style.display = $("deleteBtn").style.display = state.user ? "" : "none";
  document.querySelectorAll("#themeSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.theme === (state.theme || "auto")));
  ["setAvMsg", "passMsg"].forEach((id) => { $(id).textContent = ""; });
  resetArmed();
}

// Ikki bosqichli tasdiqlash (xavfli amallar uchun)
let armedBtn = null, armedText = "";
function resetArmed() {
  if (armedBtn) { armedBtn.textContent = armedText; armedBtn.classList.remove("armed"); armedBtn = null; }
}
function confirmThen(btn, action) {
  btn.onclick = () => {
    if (armedBtn === btn) { resetArmed(); action(); return; }
    resetArmed();
    armedBtn = btn; armedText = btn.textContent;
    btn.textContent = "Aniqmi? Yana bosing"; btn.classList.add("armed");
  };
}

document.querySelectorAll("#themeSeg .seg-btn").forEach((b) => {
  b.onclick = () => { state.theme = b.dataset.theme; save(); applyTheme(); renderSettings(); };
});
$("setLogin").onclick = () => { setAuthMode("login"); show("auth"); };
$("setRegister").onclick = () => { setAuthMode("register"); show("auth"); };
$("logoutBtn").onclick = logout;

$("setFile").onchange = (e) => {
  const f = e.target.files[0], msg = $("setAvMsg");
  if (!f || !state.user) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) return setMsg(msg, "Faqat PNG, JPG yoki WEBP rasm tanlang.", false);
  if (f.size > 5 * 1024 * 1024) return setMsg(msg, "Rasm 5 MB dan katta bo‘lmasin.", false);
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const side = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
      state.users[state.user].avatar = c.toDataURL("image/jpeg", 0.85);
      save(); renderSettings(); renderUser();
      setMsg($("setAvMsg"), "Avatar yangilandi.", true);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(f);
  e.target.value = "";
};

$("passForm").onsubmit = async (e) => {
  e.preventDefault();
  const msg = $("passMsg"), oldP = $("oldPass").value, newP = $("newPass").value;
  if (!state.user) return;
  if ((await hashPass(oldP)) !== state.users[state.user].hash) return setMsg(msg, "Hozirgi parol noto‘g‘ri.", false);
  if (newP.length < 6) return setMsg(msg, "Yangi parol kamida 6 ta belgi bo‘lsin.", false);
  state.users[state.user].hash = await hashPass(newP);
  save(); $("passForm").reset();
  setMsg(msg, "Parol o‘zgartirildi.", true);
};

confirmThen($("resetBtn"), () => {
  Object.assign(state, { xp: 0, streak: 0, lastDay: "", unlocked: 1, done: [], weekXp: 0 });
  save(); renderPath(); renderSettings();
});
confirmThen($("deleteBtn"), () => {
  delete state.users[state.user];
  state.user = null; save();
  setAuthMode("register"); show("auth");
});

applyTheme();

// ---------- Dashboard ----------
const QUESTS = [
  ["⚡", "30 XP yig‘ing", "xp", 30],
  ["📘", "1 ta dars tugating", "lessons", 1],
  ["🎯", "5 ta to‘g‘ri javob bering", "correct", 5],
];

function ensureDaily() {
  const today = new Date().toDateString();
  if (!state.daily || state.daily.date !== today) state.daily = { date: today, xp: 0, lessons: 0, correct: 0 };
}

function renderDash() {
  ensureDaily(); ensureWeek();
  $("unitProg").textContent = `${state.done.length}/${LESSONS.length} dars tugatildi`;

  // Liga kartasi
  const lg = LEAGUES[state.league || 0];
  const rank = state.bots.filter((b) => botXp(b) > state.weekXp).length + 1;
  state.rank = rank;
  $("dLeagueIcon").textContent = lg[0];
  $("dLeagueName").textContent = lg[1];
  $("dLeagueText").textContent = `Siz hozir ${rank}-o‘rindasiz`;

  // Kunlik vazifalar
  const ul = $("dQuests");
  ul.innerHTML = "";
  QUESTS.forEach(([icon, title, key, goal]) => {
    const val = Math.min(state.daily[key], goal);
    const li = document.createElement("li");
    li.className = "quest" + (val >= goal ? " done" : "");
    li.innerHTML = '<span class="qi"></span><div class="qb"><div class="qt"></div>' +
      '<div class="qbar"><div class="qfill"></div><span class="qnum"></span></div></div>';
    li.querySelector(".qi").textContent = icon;
    li.querySelector(".qt").textContent = title;
    li.querySelector(".qfill").style.width = (val / goal) * 100 + "%";
    li.querySelector(".qnum").textContent = `${val} / ${goal}`;
    ul.append(li);
  });

  // Profil kartasi
  const box = $("dProfile");
  box.innerHTML = "";
  if (state.user) {
    const u = state.users[state.user] || {};
    box.innerHTML = '<div class="prof-row"><div class="avatar-preview"></div><div><b></b><p></p></div></div>';
    const av = box.querySelector(".avatar-preview");
    if (u.avatar) av.style.backgroundImage = `url(${u.avatar})`; else av.textContent = state.user[0].toUpperCase();
    box.querySelector("b").textContent = state.user;
    box.querySelector("p").textContent = "Sozlamalarni ochish";
    box.querySelector(".prof-row").onclick = () => show("settings");
  } else {
    box.innerHTML = '<div class="prof-guest"><h3>Natijangizni saqlang</h3><p>Hisob yarating, ballaringiz yo‘qolmasin.</p><button class="btn" type="button">Hisob yaratish</button></div>';
    box.querySelector(".btn").onclick = () => { setAuthMode("register"); show("auth"); };
  }
}

$("dLeagueBtn").onclick = () => show("league");
document.querySelector(".nav-logo").onclick = () => { renderPath(); show("home"); };

// ---------- Landing ----------
document.querySelectorAll("[data-auth]").forEach((b) => {
  b.onclick = () => {
    if (state.user) { renderPath(); show("home"); return; }
    setAuthMode(b.dataset.auth);
    show("auth");
  };
});
document.querySelectorAll(".logo:not(.nav-logo)").forEach((l) => { l.onclick = () => show("landing"); });

// Demo savol
document.querySelectorAll("#demoOpts .option").forEach((b) => {
  b.onclick = () => {
    const fb = $("demoFb");
    const ok = b.dataset.ok === "1";
    document.querySelectorAll("#demoOpts .option").forEach((o) => o.classList.remove("correct", "wrong"));
    b.classList.add(ok ? "correct" : "wrong");
    fb.className = "demo-fb " + (ok ? "ok" : "bad");
    fb.textContent = ok ? "To'g'ri! Shunday mashq qilasiz." : "Yana urinib ko'ring.";
  };
});

// Email yig'ish (hozircha brauzerda saqlanadi; serverga yuborish uchun fetch qo'shing)
$("leadForm").onsubmit = (e) => {
  e.preventDefault();
  const email = $("leadEmail").value.trim();
  if (!email) return;
  if (!state.leads.includes(email)) state.leads.push(email);
  save();
  $("leadMsg").textContent = "Rahmat! Siz ro'yxatga qo'shildingiz.";
  $("leadForm").reset();
};

renderPath();
show(state.user || state.started ? "home" : "landing");
