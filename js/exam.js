// Exam page: start screen (name and email), "are you ready?" screen (its button starts the clock), the questions with
// a 60 minute countdown, then the automatic send at zero. Everything is kept in the student's own browser until sent.
//   saved = { start, answers, locked: time is up, tried: when a send began, sent: when it went }
// Google's reply cannot be read from this page, so the connection is checked just before and just after sending.
// If there is any doubt, nothing is called "sent", nothing is sent twice by itself, and the answers are kept.
(() => {
  const form = document.getElementById("exam-form"), bar = document.querySelector(".exam-bar");
  if (!form || !bar || !window.lcdForms) return;
  const { wrong, mark } = window.lcdForms;
  const KEY = "lcd-exam", LIMIT = bar.dataset.minutes * 60000;
  const root = document.documentElement, $ = (s) => document.querySelector(s);
  const clock = $(".exam-clock"), note = $(".exam-note"), aloud = $(".exam-aloud"), frame = $("iframe[name=exam-result]");
  const details = $(".exam-details"), people = [...details.querySelectorAll(".fld")], panel = $("#exam-sent");
  let state = {}, memory = {}, tick = 0, lastMark = Infinity, busy = false, last = null;

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return memory; } };
  const write = (s) => { state = memory = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing: kept in this page only */ } };
  const waiting = (s) => s.start && !s.sent;                  // started, and not sent yet
  const over = (s) => Date.now() >= s.start + LIMIT;
  const boxes = () => [...details.querySelectorAll(".inp")];
  const collect = () => Object.fromEntries([...boxes().map((b) => [b.name, b.value.trim()]), ...new FormData(form)].filter(([, v]) => v));
  const fill = (answers = {}) => {
    boxes().forEach((b) => { if (answers[b.name]) b.value = answers[b.name]; });
    for (const [k, v] of Object.entries(answers)) if (form.elements[k]) form.elements[k].value = v;
    form.dispatchEvent(new Event("change"));                  // updates "12 of 30 answered"
  };
  const noName = (s) => boxes().some((b) => !(s.answers || {})[b.name]);   // name or email missing from the saved answers
  const view = (name) => { ["ready", "on", "locked", "sent"].forEach((v) => root.classList.toggle("exam-" + v, v === name)); };
  const top = (sel) => { window.scrollTo({ top: 0, behavior: "instant" }); $(sel)?.focus({ preventScroll: true }); };

  // ---------- sending
  const wait = (ms, value) => new Promise((done) => { setTimeout(done, ms, value); });
  const online = () => Promise.race([wait(10000, false), fetch(form.action.replace("formResponse", "viewform"), { mode: "no-cors", cache: "no-store", credentials: "omit" }).then(() => true, () => false)]);
  const post = (answers) => {
    const f = document.createElement("form");
    Object.assign(f, { method: "post", action: form.action, target: frame.name, acceptCharset: "utf-8", hidden: true });
    for (const [name, value] of Object.entries(answers)) f.append(Object.assign(document.createElement("input"), { type: "hidden", name, value }));
    document.body.append(f); f.submit(); f.remove();
  };
  // One tab at a time. "offline": nothing left this device. "unsure": it probably went, but that is not certain.
  const send = async (again) => {
    if (read().tried && !again) return "unsure";
    const connected = await online(), s = read();
    if (s.sent) return "elsewhere";
    if (!connected) return "offline";
    write({ ...s, tried: Date.now() });
    const loaded = Promise.race([wait(25000, false), new Promise((done) => { frame.addEventListener("load", () => done(true), { once: true }); })]);
    post(s.answers);
    if (!(await loaded) || !(await online())) return "unsure";
    last = s;
    write({ sent: Date.now() });
    return "sent";
  };
  const alone = (job) => (navigator.locks ? navigator.locks.request(KEY, { ifAvailable: true }, (lock) => (lock ? job() : "busy")) : job());

  const say = (what) => { root.dataset.exam = what; $(".exam-up").setAttribute("aria-busy", String(what === "sending")); };
  const showSent = (how) => {
    clearInterval(tick); tick = 0;
    if (how === "auto") {
      panel.querySelector("h2").textContent = "Time is up. Your exam has been sent";
      $(".exam-autonote").hidden = false;
    }
    if (how === "elsewhere") {
      panel.querySelector("h2").textContent = "Your exam has been sent";
      panel.querySelectorAll(".exam-score").forEach((x) => { x.hidden = true; });
      $(".exam-elsewhere").hidden = false;
    }
    panel.hidden = false; view("sent"); top("#exam-sent");
  };
  // Time is up: the answers are locked and sent. Runs again when the internet returns or the page is opened again.
  const deliver = async (again) => {
    if (busy) return;
    const s = read();
    if (s.sent) { showSent("elsewhere"); return; }
    if (noName(s)) { say("details"); return; }
    busy = true;
    if (root.dataset.exam !== "offline") say("sending");
    const result = await alone(() => send(again));
    busy = false;
    if (result === "sent") showSent(over(s) ? "auto" : "sent");
    else if (result === "elsewhere") showSent("elsewhere");
    else if (result !== "busy") say(result);
  };
  const timeUp = () => {
    clearInterval(tick); tick = 0;
    const s = read(), now = waiting(s) ? s : state;
    if (!now.locked) write({ ...now, locked: true }); else state = now;
    if (!root.classList.contains("exam-locked")) {
      if (noName(state)) $(".exam-up-send").before(details);
      $("#up-title").textContent = over(state) ? "Time is up" : "Sending your exam";
      say("sending"); view("locked"); top("#up-title");
    }
    deliver();
  };
  setInterval(() => { if (root.classList.contains("exam-locked") && root.dataset.exam !== "unsure") deliver(); }, 15000);
  window.addEventListener("online", () => { if (root.classList.contains("exam-locked")) deliver(); });
  $(".exam-again").addEventListener("click", () => deliver(true));
  $(".exam-up-send").addEventListener("click", () => {
    people.forEach((f) => mark(f, wrong(f)));
    if (people.some(wrong)) return;
    write({ ...read(), answers: { ...read().answers, ...Object.fromEntries(boxes().map((b) => [b.name, b.value.trim()])) } });
    deliver();
  });
  // If Google's box shows a problem, the student can send the same answers again.
  $(".exam-resend").addEventListener("click", () => { if (last) { write({ ...last, locked: true, tried: 0 }); panel.hidden = true; timeUp(); } });

  // The student presses "Submit my exam" (forms.js has checked that every question is answered).
  document.addEventListener("exam-submit", async (e) => {
    if (busy) return;
    save(); if (!tick) return;
    busy = true;
    const result = await alone(() => send(false));
    busy = false;
    if (result === "sent" || result === "elsewhere") showSent(result);
    else if (result === "unsure" || over(state)) timeUp();
    else e.detail.failed();
  });

  // ---------- the countdown
  const show = () => {
    if (over(state)) { timeUp(); return; }
    const secs = Math.ceil(Math.min(LIMIT, state.start + LIMIT - Date.now()) / 1000);
    clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
    bar.classList.toggle("low", secs <= 600);
    note.textContent = `${form.querySelectorAll(".opts input:checked").length} of 30 answered`;
    // Read out by screen readers at a few points only, not every second.
    const at = [60, 300, 600, 1800].find((m) => secs <= m) ?? Infinity;
    if (at < lastMark) aloud.textContent = `${Math.ceil(secs / 60)} minutes left. Your exam is sent automatically when the time ends.`;
    lastMark = at;
  };
  const save = () => {
    const s = read();
    if (s.sent) { showSent("elsewhere"); return; }
    if (s.locked || over(state)) { timeUp(); return; }
    write({ ...state, ...s, answers: collect() });
  };
  const run = () => {
    fill(state.answers); view("on");
    clearInterval(tick); tick = setInterval(show, 1000);
    show();
  };
  const resume = () => { if (over(state) || state.locked || state.tried) timeUp(); else run(); };
  form.addEventListener("input", () => { if (tick) save(); if (tick) show(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (tick) show(); else if (root.classList.contains("exam-locked")) deliver();
  });
  // Another tab changed something: follow it.
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY || !state.start || state.sent) return;
    const s = read();
    if (s.sent) { state = s; showSent("elsewhere"); } else if (s.start === state.start) { state = s; if (tick) { if (s.locked) timeUp(); else { fill(s.answers); show(); } } }
  });

  // ---------- the start screen and the "are you ready?" screen (/exam#ready, so the phone's back button works)
  const screen = () => {
    if (tick || ["locked", "sent"].some((v) => root.classList.contains("exam-" + v))) return;
    if (location.hash === "#ready" && people.some(wrong)) history.replaceState(null, "", location.pathname + location.search);
    view(location.hash === "#ready" ? "ready" : "");
  };
  details.addEventListener("input", (e) => { const f = e.target.closest(".fld"); if (f.classList.contains("has-err")) mark(f, wrong(f)); });
  details.addEventListener("keydown", (e) => { if (e.key === "Enter" && !tick) $(root.classList.contains("exam-locked") ? ".exam-up-send" : ".exam-next").click(); });
  $(".exam-next").addEventListener("click", () => {
    const s = read();
    if (waiting(s)) { state = s; resume(); return; }          // already started in another tab
    people.forEach((f) => mark(f, wrong(f)));
    const bad = people.find(wrong);
    if (bad) { bad.scrollIntoView({ block: "center" }); bad.querySelector(".inp").focus({ preventScroll: true }); return; }
    write({ ...s, answers: collect() });
    history.pushState(null, "", "#ready"); screen(); top("#ready-title");
    // A double tap on Continue must not also press the button that starts the clock.
    const go = $(".exam-start"); go.disabled = true; setTimeout(() => { go.disabled = false; }, 700);
  });
  $(".exam-back").addEventListener("click", () => { history.replaceState(null, "", location.pathname + location.search); screen(); top(".exam-intro h1"); });
  window.addEventListener("popstate", screen);
  $(".exam-start").addEventListener("click", () => {
    const s = read();
    if (waiting(s)) state = s; else write({ start: Date.now(), answers: collect() });
    history.replaceState(null, "", location.pathname + location.search);
    resume(); if (tick) top("#exam-title");
  });

  state = read();
  if (waiting(state)) { fill(state.answers); resume(); }
  else {
    fill(state.answers);
    if (state.sent) {
      const when = new Date(state.sent);
      $(".exam-last").textContent = `Your last exam was sent from this device on ${when.toLocaleDateString("en-GB", { day: "numeric", month: "long" })} at ${when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.`;
      $(".exam-last").hidden = false;
    }
    state = {}; screen();
  }
})();
