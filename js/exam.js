// Exam page: start screen, "are you ready?" screen (its button starts the clock), the 60 minute countdown, and answers saved in the student's own browser.
// When the time is up nothing is sent or locked: the bar turns red and asks the student to finish and submit.
(() => {
  const form = document.getElementById("exam-form"), bar = document.querySelector(".exam-bar");
  if (!form || !bar) return;
  const KEY = "lcd-exam", LIMIT = bar.dataset.minutes * 60000, DAY = 864e5;   // after a day, the start screen shows again
  const root = document.documentElement, $ = (s) => document.querySelector(s);
  const clock = $(".exam-clock"), note = $(".exam-note"), aloud = $(".exam-aloud"), again = $(".exam-again");
  let state = {}, tick, lastMark = Infinity;

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private browsing: carry on without saving */ } };
  const forget = () => { try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } };
  const running = (s) => s.start && Date.now() - s.start < DAY;
  const save = () => { state.answers = Object.fromEntries([...new FormData(form)].filter(([, v]) => v)); write(); };
  const fill = () => {
    for (const [k, v] of Object.entries(state.answers || {})) if (form.elements[k]) form.elements[k].value = v;
    form.dispatchEvent(new Event("change"));   // updates "12 of 30 answered"
  };

  const show = () => {
    const left = Math.min(LIMIT, Math.max(0, state.start + LIMIT - Date.now())), secs = Math.ceil(left / 1000), over = secs === 0;
    clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
    bar.classList.toggle("low", !over && secs <= 600);
    bar.classList.toggle("over", over);
    note.textContent = over ? "Time is up. Please finish and submit." : `${form.querySelectorAll(".opts input:checked").length} of 30 answered`;
    // Read out by screen readers at a few points only, not every second.
    const mark = [0, 60, 300, 600, 1800].find((m) => secs <= m) ?? Infinity;
    if (mark < lastMark) aloud.textContent = over ? "Time is up. Please finish and submit your exam now." : `${Math.ceil(secs / 60)} minutes left`;
    lastMark = mark;
  };
  const run = () => {
    root.classList.add("exam-on");
    fill(); show();
    clearInterval(tick); tick = setInterval(show, 1000);
  };

  form.addEventListener("input", () => { if (state.start) { save(); show(); } });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && tick) show(); });
  document.addEventListener("form-sent", () => { clearInterval(tick); tick = 0; state = {}; forget(); root.classList.remove("exam-on"); root.classList.add("exam-sent"); });

  // The "are you ready?" screen has its own address (#ready), so the phone's back button returns to the start screen.
  const top = (sel) => { window.scrollTo({ top: 0, behavior: "instant" }); $(sel)?.focus({ preventScroll: true }); };
  const screen = () => root.classList.toggle("exam-ready", location.hash === "#ready" && !state.start && !root.classList.contains("exam-sent"));
  $(".exam-next").addEventListener("click", () => {
    history.pushState(null, "", "#ready"); screen(); top("#ready-title");
    // A double tap on Continue must not also press the button that starts the clock.
    const go = $(".exam-start"); go.disabled = true; setTimeout(() => { go.disabled = false; }, 700);
  });
  $(".exam-back").addEventListener("click", () => { history.replaceState(null, "", location.pathname + location.search); screen(); top(".exam-intro h1"); });
  window.addEventListener("popstate", screen);

  $(".exam-start").addEventListener("click", () => {
    const old = read();
    state = running(old) ? old : { start: Date.now(), answers: old.answers };
    write(); run();
    history.replaceState(null, "", location.pathname + location.search);
    screen(); top("#exam-title");
  });
  $(".exam-clear").addEventListener("click", () => { forget(); again.hidden = true; });

  state = read();
  if (running(state)) run();
  else { again.hidden = !Object.keys(state.answers || {}).length; state = {}; screen(); }
})();
