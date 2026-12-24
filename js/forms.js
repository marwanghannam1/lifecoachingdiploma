// Waiting list, exam and feedback forms: checks the answers, then sends them to Google Forms.
(() => {
  const form = document.querySelector(".sform");
  if (!form) return;
  const btn = form.querySelector(".send"), label = btn.textContent, status = form.querySelector(".fstatus");
  const isExam = form.id === "exam-form", isFeedback = form.id === "feedback-form";
  const flds = [...form.querySelectorAll(".fld")];

  const wrong = (f) => {
    const c = f.querySelector("input, textarea");
    if (c.type === "radio") return c.required && !f.querySelector("input:checked");
    if (c.type === "checkbox") return c.required && !c.checked;
    const v = c.value.trim();
    if (!v) return c.required;
    if (c.type === "email") return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    if (c.type === "tel") return v.replace(/\D/g, "").length < 10;
    return false;
  };
  const mark = (f, on) => {
    f.classList.toggle("has-err", on);
    const c = f.querySelector(".inp");
    if (c) c.setAttribute("aria-invalid", String(on));
  };
  const say = (text) => { status.classList.toggle("is-error", !!text); status.innerHTML = text; };
  const busy = (on) => { btn.disabled = on; btn.textContent = on ? "Sending…" : label; };

  const count = form.querySelector(".count b");
  const update = (e) => {
    const f = e.target.closest(".fld");
    if (f && f.classList.contains("has-err")) mark(f, wrong(f));
    if (count) count.textContent = form.querySelectorAll(".opts input:checked").length;
  };
  form.addEventListener("input", update);
  form.addEventListener("change", update);

  // The answers as Google Forms expects them (dates are sent as year, month and day).
  const answers = () => {
    const out = new URLSearchParams();
    for (const [k, v] of new FormData(form)) {
      const el = form.elements[k];
      const t = String(v).trim();
      if (!t) continue;
      if (el.type === "date") { const [y, m, d] = t.split("-"); out.set(k + "_year", y); out.set(k + "_month", +m); out.set(k + "_day", +d); }
      // A space in the number stops Google Sheets treating it as a sum and dropping the first 0.
      else if (el.type === "tel" && !/\s/.test(t)) out.set(k, t.replace(/^(\+?44|\+?\d{5})/, "$1 "));
      else out.set(k, t);
    }
    return out;
  };
  const sent = () => {
    const s = document.querySelector(".fsent");
    form.hidden = true; s.hidden = false;
    document.dispatchEvent(new Event("form-sent"));   // exam.js stops the clock
    document.querySelectorAll(".form-intro").forEach((x) => { x.hidden = true; });
    s.scrollIntoView({ block: "start" }); s.focus({ preventScroll: true });
  };
  const failed = () => {
    busy(false);
    say('Sorry, that did not send. Your answers are still here: please check your internet and try again, or email <a href="mailto:info@haqacademyhub.com">info@haqacademyhub.com</a>.');
  };

  form.addEventListener("submit", (e) => {
    const bad = flds.filter((f) => { const w = wrong(f); mark(f, w); return w; });
    say("");
    if (bad.length) {
      e.preventDefault();
      say(bad.length === 1 ? "One question still needs an answer." : `${bad.length} questions still need an answer.`);
      bad[0].scrollIntoView({ block: "center" });
      bad[0].querySelector("input, textarea").focus({ preventScroll: true });
      return;
    }
    if (isFeedback && !answers().size) { e.preventDefault(); say("Please answer at least one question first."); return; }
    if (form.querySelector(".hp input").value) { e.preventDefault(); sent(); return; }   // a robot: send nothing
    if (!navigator.onLine) { e.preventDefault(); failed(); return; }
    busy(true);
    if (isExam) {
      // The exam is sent into the frame below it, where Google shows the "View score" button.
      const frame = document.querySelector("iframe[name=exam-result]");
      const slow = setTimeout(failed, 25000);
      frame.addEventListener("load", () => { clearTimeout(slow); sent(); }, { once: true });
      return;
    }
    e.preventDefault();
    const stop = new AbortController(), slow = setTimeout(() => stop.abort(), 25000);
    fetch(form.action, { method: "POST", mode: "no-cors", credentials: "omit", body: answers(), signal: stop.signal })
      .then(sent, failed).finally(() => clearTimeout(slow));
  });
})();
