/* =========================================================
   Weight-loss companion — vanilla JS
   All data persists in localStorage under key "wlc.v1"
   ========================================================= */

const KEY = "wlc.v1";
const TODAY = () => new Date().toISOString().slice(0, 10);
const PLAN = {
  startWeight: 86,
  goalWeight:  65,
  startDate:   "2026-05-09",  // today; user can edit later if needed
  weeks: 26,
  kcalLow: 1500,
  kcalHigh: 1700,
};

/* ---------- Storage ---------- */
const Store = {
  load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; }
    catch { return {}; }
  },
  save(data) { localStorage.setItem(KEY, JSON.stringify(data)); },
  get(field, fallback) { const d = this.load(); return d[field] ?? fallback; },
  set(field, value) { const d = this.load(); d[field] = value; this.save(d); },
  patch(obj) { const d = this.load(); Object.assign(d, obj); this.save(d); },
};

/* ---------- Data: workouts (7-day rotation, scales by month phase) ---------- */
const WORKOUTS = [
  { day: "Sun", name: "Walk + Mobility", focus: "Brisk walk + full-body stretch",
    exercises: [
      { t: "Brisk walk (outdoor or in place)", d: "Steady pace, can hold a conversation", reps: "20 min" },
      { t: "Standing side stretch",            d: "Reach overhead, lean each side",       reps: "5 / side" },
      { t: "Hip openers",                      d: "Slow figure-4 stretch on chair",       reps: "30s / side" },
      { t: "Cat–cow",                          d: "On hands & knees, flow gently",        reps: "10 reps" },
      { t: "Deep breathing",                   d: "4 in, 6 out — calm finish",            reps: "5 min" },
    ]},
  { day: "Mon", name: "Lower Body", focus: "Legs, glutes, joint-friendly",
    exercises: [
      { t: "Bodyweight squat",        d: "Sit-back to chair height, knees track toes",   reps: "{r1}" },
      { t: "Glute bridge",            d: "Lie on back, lift hips, squeeze glutes",       reps: "{r1}" },
      { t: "Reverse lunge",           d: "Step back, optional hand on wall",             reps: "{r2} / side" },
      { t: "Calf raise",              d: "Hold edge of counter for balance",             reps: "{r1}" },
      { t: "Wall sit",                d: "Slide down to comfortable depth",              reps: "{hold}" },
      { t: "Hamstring stretch",       d: "Heel forward, hinge at hips",                  reps: "30s / side" },
    ]},
  { day: "Tue", name: "Walk + Core", focus: "Cardio + abs and back",
    exercises: [
      { t: "Brisk walk",              d: "Outdoor preferred — sun + steps",              reps: "25 min" },
      { t: "Dead bug",                d: "On back, opposite arm + leg, slow",            reps: "{r2} / side" },
      { t: "Bird dog",                d: "On hands & knees, balance + extend",           reps: "{r2} / side" },
      { t: "Modified plank",          d: "Knees down, straight line shoulder-to-knee",   reps: "{hold}" },
      { t: "Side plank (knees)",      d: "Hip lifted, gentle breath",                    reps: "{hold} / side" },
    ]},
  { day: "Wed", name: "Upper Body", focus: "Chest, back, shoulders, arms",
    exercises: [
      { t: "Wall or knee push-up",    d: "Choose level that lets you complete reps",     reps: "{r1}" },
      { t: "Doorway row (towel)",     d: "Loop towel around door handle, pull",          reps: "{r1}" },
      { t: "Shoulder press (bottle)", d: "Use water bottles or 1L pots",                 reps: "{r1}" },
      { t: "Bicep curl",              d: "Slow on the way down",                         reps: "{r1}" },
      { t: "Tricep dip on chair",     d: "Sturdy chair, knees bent",                     reps: "{r2}" },
      { t: "Doorway chest stretch",   d: "Forearm on frame, lean through",               reps: "30s / side" },
    ]},
  { day: "Thu", name: "Cardio Intervals", focus: "Heart-rate up, low impact",
    exercises: [
      { t: "Warm-up march",                 d: "In place, swing arms",                   reps: "3 min" },
      { t: "March + reach (work)",          d: "Knees up, arms overhead",                reps: "{int} on" },
      { t: "Slow march (rest)",             d: "Recover, breathe",                       reps: "{rest} off" },
      { t: "Repeat work / rest cycle",      d: "Build the round count slowly",           reps: "× {rounds}" },
      { t: "Cool-down walk",                d: "Slow pace, deep breathing",              reps: "3 min" },
    ]},
  { day: "Fri", name: "Full Body + Mobility", focus: "Total body, flexibility",
    exercises: [
      { t: "Sun-salutation flow",     d: "Slow, controlled — mobility focus",            reps: "{r2} rounds" },
      { t: "Squat-to-stand",          d: "Hands forward, fluid motion",                  reps: "{r1}" },
      { t: "Bent-over row (bottle)",  d: "Flat back, pull elbows back",                  reps: "{r1}" },
      { t: "Glute bridge hold",       d: "Top position, tight glutes",                   reps: "{hold}" },
      { t: "Standing forward fold",   d: "Soft knees, release lower back",               reps: "60s" },
      { t: "Child's pose",            d: "Long, calm breaths",                           reps: "60s" },
    ]},
  { day: "Sat", name: "Long Walk + Yoga", focus: "Endurance + recovery",
    exercises: [
      { t: "Long walk",               d: "Try a park or quieter neighborhood route",     reps: "{walk}" },
      { t: "Standing hamstring",      d: "Heel forward, hinge at hips",                  reps: "30s / side" },
      { t: "Pigeon (chair)",          d: "Ankle on opposite knee, lean forward",         reps: "45s / side" },
      { t: "Spinal twist (seated)",   d: "Slow rotation, breathe into back",             reps: "30s / side" },
      { t: "Legs-up-the-wall",        d: "Calm finish — great for desk legs",            reps: "3 min" },
    ]},
];

/* Phase parameters by month (1–6) */
const PHASES = [
  { month: 1, label: "Foundation",  r1: "8 reps × 2",  r2: "6 reps × 2",  hold: "20s × 2",  int: "30s",  rest: "60s",  rounds: 6,  walk: "30 min" },
  { month: 2, label: "Build",       r1: "10 reps × 2", r2: "8 reps × 2",  hold: "25s × 2",  int: "40s",  rest: "60s",  rounds: 7,  walk: "35 min" },
  { month: 3, label: "Strengthen",  r1: "10 reps × 3", r2: "8 reps × 3",  hold: "30s × 3",  int: "45s",  rest: "45s",  rounds: 8,  walk: "40 min" },
  { month: 4, label: "Intensify",   r1: "12 reps × 3", r2: "10 reps × 3", hold: "35s × 3",  int: "50s",  rest: "40s",  rounds: 9,  walk: "45 min" },
  { month: 5, label: "Refine",      r1: "12 reps × 3", r2: "10 reps × 3", hold: "40s × 3",  int: "60s",  rest: "30s",  rounds: 10, walk: "50 min" },
  { month: 6, label: "Sustain",     r1: "15 reps × 3", r2: "12 reps × 3", hold: "45s × 3",  int: "60s",  rest: "30s",  rounds: 10, walk: "60 min" },
];

/* ---------- Data: Bangladeshi halal meal plan (7 days) ---------- */
const MEAL_PLAN = [
  { day: "Sunday", meals: [
      { type: "Breakfast", t: "2 eggs + 1 ruti + cucumber", d: "Whole-wheat ruti, sliced cucumber, green chilli on the side. Black tea, no sugar.", kcal: 380 },
      { type: "Lunch",     t: "Grilled chicken + ½ cup rice + dal + shak", d: "Palm-size chicken breast (no skin), 1 small bowl masoor dal, sautéed lal shak.", kcal: 520 },
      { type: "Snack",     t: "1 apple + 8 almonds", d: "Eat slowly between classes — keeps blood sugar steady.", kcal: 180 },
      { type: "Dinner",    t: "Rohu fish curry (light) + ½ cup rice + salad", d: "Use 1 tsp oil. Big plate of cucumber, tomato, onion, lemon.", kcal: 480 },
    ]},
  { day: "Monday", meals: [
      { type: "Breakfast", t: "Vegetable khichuri (small bowl) + boiled egg", d: "Moong + masoor, plenty of vegetables, very little oil.", kcal: 400 },
      { type: "Lunch",     t: "Chickpea curry + 1 ruti + salad", d: "Cholar dal style, 1 ruti, big mixed salad with lemon.", kcal: 500 },
      { type: "Snack",     t: "1 small banana + plain yogurt (½ cup)", d: "Mishti doi swap — use plain doi.", kcal: 180 },
      { type: "Dinner",    t: "Chicken jhol + ½ cup rice + lau bhaji", d: "Light gravy, no extra oil. Bottle gourd is filling and low calorie.", kcal: 500 },
    ]},
  { day: "Tuesday", meals: [
      { type: "Breakfast", t: "Oats with milk + 1 boiled egg", d: "½ cup oats, low-fat milk, sprinkle of cinnamon, no sugar.", kcal: 350 },
      { type: "Lunch",     t: "Fish curry (tilapia/pangash) + ½ cup rice + dal", d: "Pan-fried lightly then in tomato curry.", kcal: 520 },
      { type: "Snack",     t: "Cucumber + chickpea chaat (small)", d: "Chola, onion, tomato, lemon, chaat masala — no oil.", kcal: 200 },
      { type: "Dinner",    t: "Egg bhuna + 1 ruti + spinach (palong shak)", d: "2 eggs, onion-tomato bhuna, sautéed spinach.", kcal: 460 },
    ]},
  { day: "Wednesday", meals: [
      { type: "Breakfast", t: "Paratha-free morning: 2 eggs + 1 small ruti + tomato", d: "Skip oily paratha. Lemon water before.", kcal: 360 },
      { type: "Lunch",     t: "Beef curry (lean, small portion) + ½ cup rice + dal", d: "Palm-size lean beef, trim visible fat. Once a week max.", kcal: 560 },
      { type: "Snack",     t: "1 pear + green tea", d: "Pear is filling and easy on the stomach.", kcal: 130 },
      { type: "Dinner",    t: "Mixed vegetable curry + 1 ruti + plain yogurt", d: "Potato, beans, carrot, cauliflower — minimal oil.", kcal: 440 },
    ]},
  { day: "Thursday", meals: [
      { type: "Breakfast", t: "Plain yogurt + 1 banana + 1 tbsp peanuts", d: "Build your own bowl — protein, fruit, healthy fat.", kcal: 340 },
      { type: "Lunch",     t: "Grilled chicken salad + 1 ruti", d: "Lots of greens, cucumber, tomato; chicken on top, lemon dressing.", kcal: 480 },
      { type: "Snack",     t: "Boiled chickpeas (¼ cup) + lemon", d: "Excellent before evening classes — slow energy.", kcal: 160 },
      { type: "Dinner",    t: "Hilsa or rui (small piece) + ½ cup rice + dal + salad", d: "Steam or light curry. Easy on oil.", kcal: 510 },
    ]},
  { day: "Friday", meals: [
      { type: "Breakfast", t: "Vegetable omelette (2 eggs) + 1 ruti", d: "Onion, tomato, capsicum, coriander.", kcal: 380 },
      { type: "Lunch",     t: "Family meal — practice portion control", d: "Half plate vegetables + salad, quarter rice, quarter protein. Stop at 80% full.", kcal: 600 },
      { type: "Snack",     t: "1 orange + 6 almonds", d: "If invited for tea, take dry roasted instead of fried snacks.", kcal: 170 },
      { type: "Dinner",    t: "Light dinner: chicken broth soup + 1 ruti", d: "After a heavier lunch, go light. Plenty of vegetables in the soup.", kcal: 380 },
    ]},
  { day: "Saturday", meals: [
      { type: "Breakfast", t: "Smoothie: yogurt + banana + oats + peanut butter (1 tsp)", d: "One blender meal — fast on busy mornings.", kcal: 380 },
      { type: "Lunch",     t: "Lentil khichuri + grilled chicken + salad", d: "Comforting but balanced — go heavy on the salad.", kcal: 540 },
      { type: "Snack",     t: "Boiled egg + cucumber sticks", d: "Keep in fridge for grab-and-go.", kcal: 130 },
      { type: "Dinner",    t: "Fish kebab (baked) + sautéed vegetables + ½ cup rice", d: "Marinated fish, baked not fried. Big vegetable side.", kcal: 480 },
    ]},
];

/* ---------- Daily checklist template ---------- */
const DAILY_TASKS = [
  { id: "workout",  t: "Complete today's 30-min workout", d: "See the Exercise tab",            tag: "Move" },
  { id: "walk",     t: "Hit your walking goal",           d: "7,000–8,000 steps or 35–45 min", tag: "Steps" },
  { id: "meals",    t: "Follow today's meal plan",        d: "Breakfast, lunch, dinner, snack", tag: "Eat" },
  { id: "water",    t: "Drink 8+ glasses of water",       d: "Roughly 2 to 2.5 litres",         tag: "Hydrate" },
  { id: "breaks",   t: "Take screen-breaks every 90 min", d: "Stand, stretch, walk 2 minutes",  tag: "Reset" },
  { id: "sleep",    t: "Sleep 7 hours tonight",           d: "No screens 30 min before bed",    tag: "Rest" },
];

/* ---------- Quotes ---------- */
const QUOTES = [
  { q: "Small actions, repeated daily, become the body you live in.",       s: "" },
  { q: "Discipline is choosing what you want most over what you want now.",  s: "Abraham Lincoln" },
  { q: "Take care of your body. It's the only place you have to live.",      s: "Jim Rohn" },
  { q: "He who has health has hope; and he who has hope has everything.",    s: "Arabian proverb" },
  { q: "The journey of a thousand miles begins with a single step.",         s: "Lao Tzu" },
  { q: "You don't have to be extreme. Just consistent.",                     s: "" },
  { q: "Slow progress is still progress. Trust the process.",                s: "" },
];

/* =========================================================
   App init
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  // Ensure plan settings persist
  if (!Store.get("plan")) Store.set("plan", PLAN);

  bindTabs();
  renderDashboard();
  renderExercise();
  renderMeals();
  renderProgress();
  // Advice is static HTML — no render needed

  // Default tab
  switchTab("dashboard");

  // Service worker for PWA (only when served over http/https)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
});

/* ---------- Tab switching ---------- */
function bindTabs() {
  document.querySelectorAll(".tabbar button").forEach(b => {
    b.addEventListener("click", () => switchTab(b.dataset.tab));
  });
}
function switchTab(name) {
  document.querySelectorAll(".tabbar button").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === name);
  });
  document.querySelectorAll(".view").forEach(v => {
    v.classList.toggle("active", v.id === "view-" + name);
  });
  window.scrollTo({ top: 0, behavior: "instant" });
  // Refresh dashboard when revisited (data may have changed elsewhere)
  if (name === "dashboard") renderDashboard();
  if (name === "progress")  renderProgress();
}

/* =========================================================
   Dashboard
   ========================================================= */
function renderDashboard() {
  const entries = Store.get("entries", []);
  const sorted  = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const latest  = sorted.at(-1);
  const current = latest ? latest.weight : PLAN.startWeight;

  // Greet
  const hour = new Date().getHours();
  const greet = hour < 5 ? "Late night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  $("#greet").innerHTML = `${greet}, <em>let's go</em>`;
  $("#date").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });

  // Hero weight
  $("#hero-weight").textContent = current.toFixed(1);
  const lost = PLAN.startWeight - current;
  const togo = current - PLAN.goalWeight;
  const pct = Math.max(0, Math.min(100, (lost / (PLAN.startWeight - PLAN.goalWeight)) * 100));
  $("#progress-fill").style.width = pct.toFixed(1) + "%";
  $("#progress-pct").textContent = pct.toFixed(0) + "% of goal";
  $("#progress-togo").textContent = `${togo.toFixed(1)} kg to go`;

  const deltaEl = $("#hero-delta");
  if (sorted.length >= 2) {
    const prev = sorted.at(-2).weight;
    const diff = current - prev;
    deltaEl.className = "delta " + (diff > 0 ? "up" : "down");
    deltaEl.innerHTML = `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff).toFixed(1)} kg since last entry`;
    deltaEl.style.display = "inline-flex";
  } else {
    deltaEl.style.display = "none";
  }

  // Quick stats
  const week = currentWeekNumber();
  const expected = PLAN.startWeight - (week * 0.7); // expected at 0.7kg/week
  const phase = currentPhase();
  $("#stat-week").textContent  = `Week ${week} / ${PLAN.weeks}`;
  $("#stat-week-sub").textContent  = phase.label + " phase";
  $("#stat-target").textContent = expected.toFixed(1);
  $("#stat-target-sub").textContent = "kg expected this week";
  $("#stat-kcal").textContent = `${PLAN.kcalLow}–${PLAN.kcalHigh}`;
  $("#stat-kcal-sub").textContent = "kcal daily target";
  const streak = calcStreak();
  $("#stat-streak").textContent = streak + (streak === 1 ? " day" : " days");
  $("#stat-streak-sub").textContent = "tracking streak";

  // Today checklist
  const today = TODAY();
  const todayState = Store.get("checklist", {})[today] || {};
  const list = $("#today-checklist");
  list.innerHTML = "";
  DAILY_TASKS.forEach(task => {
    const done = !!todayState[task.id];
    const el = document.createElement("div");
    el.className = "check" + (done ? " done" : "");
    el.innerHTML = `
      <div class="box"><svg viewBox="0 0 24 24"><polyline points="4,12 10,18 20,6"/></svg></div>
      <div class="body"><div class="t">${task.t}</div><div class="d">${task.d}</div></div>
      <span class="pill gray">${task.tag}</span>
    `;
    el.addEventListener("click", () => toggleTask(task.id));
    list.appendChild(el);
  });

  // Quote of the day
  const seed = new Date().getDate() % QUOTES.length;
  const quote = QUOTES[seed];
  $("#quote").innerHTML = `${quote.q}${quote.s ? `<span class="src">— ${quote.s}</span>` : ""}`;
}

function toggleTask(id) {
  const all = Store.get("checklist", {});
  const today = TODAY();
  const day = all[today] || {};
  day[id] = !day[id];
  all[today] = day;
  Store.set("checklist", all);
  renderDashboard();
}

function calcStreak() {
  const checklist = Store.get("checklist", {});
  let n = 0;
  const d = new Date();
  while (true) {
    const k = d.toISOString().slice(0,10);
    const day = checklist[k];
    if (day && Object.values(day).filter(Boolean).length >= 3) {
      n++;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  return n;
}

function currentWeekNumber() {
  const start = new Date(PLAN.startDate);
  const now = new Date();
  const diff = Math.max(1, Math.ceil((now - start) / (7 * 86400000)));
  return Math.min(diff, PLAN.weeks);
}
function currentPhase() {
  const week = currentWeekNumber();
  const monthIdx = Math.min(5, Math.floor((week - 1) / (PLAN.weeks / 6)));
  return PHASES[monthIdx];
}

/* =========================================================
   Exercise
   ========================================================= */
let selectedDayIdx = new Date().getDay(); // 0 = Sun

function renderExercise() {
  // Day strip
  const strip = $("#day-strip");
  strip.innerHTML = "";
  const today = new Date().getDay();
  WORKOUTS.forEach((w, i) => {
    const b = document.createElement("button");
    if (i === selectedDayIdx) b.classList.add("active");
    if (i === today) b.classList.add("today");
    b.innerHTML = `<span>${w.day.toUpperCase()}</span><span class="num">${i+1}</span>`;
    b.addEventListener("click", () => { selectedDayIdx = i; renderExercise(); });
    strip.appendChild(b);
  });

  // Phase indicator
  const phase = currentPhase();
  const phaseEl = $("#phase-bar");
  phaseEl.innerHTML = "";
  for (let m = 1; m <= 6; m++) {
    const span = document.createElement("span");
    if (m < phase.month) span.classList.add("done");
    if (m === phase.month) span.classList.add("active");
    phaseEl.appendChild(span);
  }
  $("#phase-label").textContent = `Month ${phase.month} of 6 — ${phase.label}`;

  // Workout card
  const w = WORKOUTS[selectedDayIdx];
  $("#workout-name").textContent = w.name;
  $("#workout-meta").textContent = `${w.day} · ${w.focus} · ~30 min`;

  const list = $("#exercise-list");
  list.innerHTML = "";
  w.exercises.forEach((ex, i) => {
    const reps = ex.reps
      .replace("{r1}", phase.r1)
      .replace("{r2}", phase.r2)
      .replace("{hold}", phase.hold)
      .replace("{int}", phase.int)
      .replace("{rest}", phase.rest)
      .replace("{rounds}", phase.rounds)
      .replace("{walk}", phase.walk);
    const row = document.createElement("div");
    row.className = "exercise";
    row.innerHTML = `
      <div class="num">${i+1}</div>
      <div class="body"><div class="t">${ex.t}</div><div class="d">${ex.d}</div></div>
      <div class="reps">${reps}</div>
    `;
    list.appendChild(row);
  });
}

/* =========================================================
   Meals
   ========================================================= */
let selectedMealDay = new Date().getDay();

function renderMeals() {
  // Day strip
  const strip = $("#meal-day-strip");
  strip.innerHTML = "";
  const today = new Date().getDay();
  MEAL_PLAN.forEach((m, i) => {
    const b = document.createElement("button");
    if (i === selectedMealDay) b.classList.add("active");
    if (i === today) b.classList.add("today");
    b.innerHTML = `<span>${m.day.slice(0,3).toUpperCase()}</span><span class="num">${i+1}</span>`;
    b.addEventListener("click", () => { selectedMealDay = i; renderMeals(); });
    strip.appendChild(b);
  });

  const day = MEAL_PLAN[selectedMealDay];
  $("#meal-day-title").textContent = day.day;
  const total = day.meals.reduce((s, m) => s + m.kcal, 0);
  $("#meal-kcal-total").textContent = `~${total} kcal`;

  const swatches = { Breakfast: "amber", Lunch: "moss", Snack: "gold", Dinner: "sky" };
  const icons    = { Breakfast: "B", Lunch: "L", Snack: "S", Dinner: "D" };

  const list = $("#meal-list");
  list.innerHTML = "";
  day.meals.forEach(m => {
    const cls = swatches[m.type] === "moss" ? "" : swatches[m.type];
    const row = document.createElement("div");
    row.className = "meal";
    row.innerHTML = `
      <div class="swatch ${cls}">${icons[m.type]}</div>
      <div class="body">
        <div class="label">${m.type}</div>
        <div class="t">${m.t}</div>
        <div class="d">${m.d}</div>
        <div class="kcal">~${m.kcal} kcal</div>
      </div>
    `;
    list.appendChild(row);
  });
}

/* =========================================================
   Progress
   ========================================================= */
function renderProgress() {
  const entries = Store.get("entries", []);
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));

  // Form defaults — today's date
  const dateInput = $("#in-date");
  if (!dateInput.value) dateInput.value = TODAY();

  // Chart
  drawChart(sorted);

  // Summary
  if (sorted.length) {
    const first = sorted[0];
    const last  = sorted.at(-1);
    const lost  = first.weight - last.weight;
    $("#summary-lost").textContent = (lost >= 0 ? "−" : "+") + Math.abs(lost).toFixed(1) + " kg";
    $("#summary-entries").textContent = sorted.length + (sorted.length === 1 ? " entry" : " entries");
  } else {
    $("#summary-lost").textContent = "—";
    $("#summary-entries").textContent = "0 entries";
  }

  // History list
  const list = $("#entry-list");
  list.innerHTML = "";
  if (!sorted.length) {
    list.innerHTML = `<p class="muted center" style="padding:20px">No entries yet. Log your first weigh-in above.</p>`;
  } else {
    [...sorted].reverse().forEach(e => {
      const extras = [];
      if (e.waist) extras.push(`waist ${e.waist} cm`);
      if (e.water) extras.push(`${e.water} cups water`);
      if (e.sleep) extras.push(`${e.sleep}h sleep`);
      if (e.steps) extras.push(`${e.steps} steps`);
      if (e.mood)  extras.push(e.mood);
      const row = document.createElement("div");
      row.className = "entry";
      row.innerHTML = `
        <div class="date">${formatDate(e.date)}</div>
        <div>
          <div class="w">${e.weight.toFixed(1)} kg</div>
          ${extras.length ? `<div class="extras">${extras.join(" · ")}</div>` : ""}
          ${e.notes ? `<div class="extras" style="font-style:italic">"${escapeHtml(e.notes)}"</div>` : ""}
        </div>
        <button class="del" data-date="${e.date}" aria-label="Delete">×</button>
      `;
      list.appendChild(row);
    });
    list.querySelectorAll(".del").forEach(btn => {
      btn.addEventListener("click", () => deleteEntry(btn.dataset.date));
    });
  }

  // Weekly calendar
  renderWeekGrid();
}

function saveEntry(e) {
  e.preventDefault();
  const data = {
    date:   $("#in-date").value || TODAY(),
    weight: parseFloat($("#in-weight").value),
    waist:  parseFloat($("#in-waist").value)  || null,
    water:  parseInt($("#in-water").value)    || null,
    sleep:  parseFloat($("#in-sleep").value)  || null,
    steps:  parseInt($("#in-steps").value)    || null,
    mood:   $("#in-mood").value || null,
    notes:  $("#in-notes").value.trim() || null,
  };
  if (isNaN(data.weight) || data.weight < 30 || data.weight > 300) {
    return toast("Enter a realistic weight in kg");
  }
  const entries = Store.get("entries", []);
  const idx = entries.findIndex(x => x.date === data.date);
  if (idx >= 0) entries[idx] = data;
  else entries.push(data);
  Store.set("entries", entries);

  // Reset extra fields, keep date + weight in case of correction
  $("#in-waist").value = "";
  $("#in-water").value = "";
  $("#in-sleep").value = "";
  $("#in-steps").value = "";
  $("#in-notes").value = "";
  $("#in-mood").value  = "";

  toast(idx >= 0 ? "Entry updated" : "Entry saved");
  renderProgress();
  renderDashboard();
}

function deleteEntry(date) {
  if (!confirm("Delete this entry?")) return;
  const entries = Store.get("entries", []).filter(e => e.date !== date);
  Store.set("entries", entries);
  renderProgress();
  renderDashboard();
}

function renderWeekGrid() {
  const grid = $("#week-grid");
  grid.innerHTML = "";
  const checklist = Store.get("checklist", {});
  const today = new Date();
  // Show last 28 days, ending today (4 weeks)
  const days = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0,10));
  }
  days.forEach((iso, idx) => {
    const cell = document.createElement("div");
    cell.className = "cell";
    if (iso === TODAY()) cell.classList.add("today");
    const c = checklist[iso];
    if (c) {
      const completed = Object.values(c).filter(Boolean).length;
      if (completed >= 5) cell.classList.add("done");
      else if (completed >= 2) cell.classList.add("partial");
    }
    const d = new Date(iso);
    cell.textContent = d.getDate();
    cell.title = iso;
    grid.appendChild(cell);
  });
}

/* ---------- Canvas weight chart ---------- */
function drawChart(entries) {
  const canvas = $("#chart");
  const empty = $("#chart-empty");
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const W = rect.width, H = rect.height;
  ctx.clearRect(0, 0, W, H);

  if (entries.length < 1) {
    empty.style.display = "grid";
    empty.textContent = "Add your first weight to see the trend.";
    return;
  }
  empty.style.display = "none";

  // Build target line: PLAN.startWeight at week 0 → goal at week 26
  const padL = 28, padR = 12, padT = 14, padB = 22;
  const startTime = new Date(PLAN.startDate).getTime();
  const endTime   = startTime + PLAN.weeks * 7 * 86400000;
  const allWeights = entries.map(e => e.weight)
    .concat([PLAN.startWeight, PLAN.goalWeight - 1, PLAN.goalWeight]);
  const wMin = Math.min(...allWeights) - 1;
  const wMax = Math.max(...allWeights) + 1;

  const xFor = t => padL + ((t - startTime) / (endTime - startTime)) * (W - padL - padR);
  const yFor = w => padT + ((wMax - w) / (wMax - wMin)) * (H - padT - padB);

  // Grid lines & labels
  ctx.strokeStyle = "#eee5d2";
  ctx.fillStyle   = "#7a8579";
  ctx.font = "10px Plus Jakarta Sans, sans-serif";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const w = wMin + (wMax - wMin) * (i / 4);
    const y = yFor(w);
    ctx.beginPath();
    ctx.moveTo(padL, y); ctx.lineTo(W - padR, y);
    ctx.stroke();
    ctx.fillText(w.toFixed(0), 4, y);
  }

  // Goal target line (start → goal)
  ctx.strokeStyle = "#c08552";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(xFor(startTime), yFor(PLAN.startWeight));
  ctx.lineTo(xFor(endTime),   yFor(PLAN.goalWeight));
  ctx.stroke();
  ctx.setLineDash([]);

  // Goal marker
  ctx.fillStyle = "#c08552";
  ctx.fillText("goal " + PLAN.goalWeight, W - padR - 38, yFor(PLAN.goalWeight) - 8);

  // Actual entries — area + line
  const points = entries.map(e => ({
    x: xFor(new Date(e.date).getTime()),
    y: yFor(e.weight),
  }));

  // Area
  const grad = ctx.createLinearGradient(0, padT, 0, H - padB);
  grad.addColorStop(0, "rgba(47,93,58,0.18)");
  grad.addColorStop(1, "rgba(47,93,58,0.02)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(points[0].x, H - padB);
  points.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(points.at(-1).x, H - padB);
  ctx.closePath();
  ctx.fill();

  // Line
  ctx.strokeStyle = "#2f5d3a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.stroke();

  // Dots
  points.forEach(p => {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2f5d3a";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

/* =========================================================
   Helpers
   ========================================================= */
function $(s) { return document.querySelector(s); }
function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c])); }
function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

/* Expose handlers used by inline onsubmit */
window.saveEntry = saveEntry;
window.exportData = function() {
  const blob = new Blob([JSON.stringify(Store.load(), null, 2)], { type: "application/json" });
  const url  = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `weight-data-${TODAY()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast("Data exported");
};
window.clearData = function() {
  if (!confirm("Erase ALL tracked data? This cannot be undone.")) return;
  localStorage.removeItem(KEY);
  location.reload();
};
window.importData = function(input) {
  const f = input.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      Store.save(data);
      toast("Data imported");
      renderDashboard(); renderProgress();
    } catch { toast("Could not read file"); }
  };
  r.readAsText(f);
  input.value = "";
};
