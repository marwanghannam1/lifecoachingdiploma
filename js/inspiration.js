// lifecoachingdiploma.com/inspiration: "Click To Be Inspired" picks one of the 62 Module 1 values at random and shows
// 5 ways to live it today. Ticks ("I lived this value for a day") are kept on this device only.
(function () {
  var V = window.LCD_VALUES || [], AREAS = window.LCD_AREAS || [];
  var ICONS = { "Family": "👪", "Work and school": "💼", "Health": "💪", "Heart": "❤️", "Daily life": "☀️" };
  var COLS = ["var(--sun)", "var(--pink)", "var(--teal)", "var(--cobalt)", "var(--violet)"];
  var KEY = "lcd-values-lived";
  var $ = function (id) { return document.getElementById(id); };
  var card = $("ins-card"), cur = -1;

  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }

  function count() { $("ins-count").textContent = load().length; $("il-count").textContent = load().length; }

  function show(i, push) {
    cur = i; var v = V[i], lived = load().indexOf(v.n) > -1;
    card.hidden = false; $("ins-intro").hidden = true; $("ins-list").hidden = true; $("ins-main").hidden = false;
    card.style.setProperty("--c", COLS[i % COLS.length]);
    $("ins-name").textContent = v.n;
    $("ins-meaning").textContent = v.m;
    var ol = $("ins-ways"); ol.innerHTML = "";
    v.w.forEach(function (t, k) {
      var li = document.createElement("li"), a = AREAS[k];
      li.innerHTML = '<span class="ins-area"><span aria-hidden="true">' + (ICONS[a] || "•") + "</span> " + a + "</span>";
      var p = document.createElement("span"); p.className = "ins-text"; p.textContent = t; li.appendChild(p); ol.appendChild(li);
    });
    var tick = $("ins-tick"); tick.setAttribute("aria-checked", lived ? "true" : "false"); tick.classList.toggle("on", lived);
    count();
    if (push !== false) { try { history.replaceState(null, "", "#" + slug(v.n)); } catch (e) { location.hash = slug(v.n); } }
    card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
  }

  function pick() { var i; do { i = Math.floor(Math.random() * V.length); } while (V.length > 1 && i === cur); return i; }

  $("ins-go").addEventListener("click", function () { show(pick()); card.scrollIntoView({ behavior: "smooth", block: "start" }); });

  $("ins-tick").addEventListener("click", function () {
    if (cur < 0) return;
    var a = load(), n = V[cur].n, at = a.indexOf(n);
    if (at > -1) a.splice(at, 1); else a.push(n);
    save(a); show(cur, false);
    if (at < 0) { var m = $("ins-well"); m.hidden = false; clearTimeout(m._t); m._t = setTimeout(function () { m.hidden = true; }, 2500); }
  });

  $("ins-copy").addEventListener("click", function () {
    var b = this, url = location.href.split("#")[0] + "#" + slug(V[cur].n);
    var done = function () { b.textContent = "Link copied"; setTimeout(function () { b.textContent = "Copy a link to this value"; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
  });

  function list() {
    var a = load(), ul = $("il-ul"); ul.innerHTML = "";
    $("il-empty").hidden = a.length > 0;
    V.forEach(function (v, i) {
      if (a.indexOf(v.n) < 0) return;
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.textContent = v.n; b.addEventListener("click", function () { show(i); window.scrollTo(0, 0); });
      li.appendChild(b); ul.appendChild(li);
    });
    count(); $("ins-main").hidden = true; $("ins-list").hidden = false; window.scrollTo(0, 0);
  }
  $("ins-count-btn").addEventListener("click", list);
  Array.prototype.forEach.call(document.querySelectorAll(".ins-back"), function (b) {
    b.addEventListener("click", function () { $("ins-list").hidden = true; $("ins-main").hidden = false; });
  });

  // the full list of values at the bottom opens any value
  Array.prototype.forEach.call(document.querySelectorAll("[data-vi]"), function (b) {
    b.addEventListener("click", function () { show(+b.getAttribute("data-vi")); card.scrollIntoView({ behavior: "smooth", block: "start" }); });
  });

  count();
  var h = decodeURIComponent(location.hash.slice(1));
  if (h) for (var i = 0; i < V.length; i++) if (slug(V[i].n) === h) { show(i, false); break; }
})();
