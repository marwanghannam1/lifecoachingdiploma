// lifecoachingdiploma.com/go (was /inspiration): "Click To Be Inspired" picks one of the 57 Module 1 values at random and shows
// 5 ways to live it today. Ticks ("I lived this value for a day") are kept on this device only.
(function () {
  var V = window.LCD_VALUES || [], AREAS = window.LCD_AREAS || [];
  var ICONS = { "Family": "👪", "Work and school": "💼", "Health": "💪", "Heart": "❤️", "Daily life": "☀️" };
  var COLS = ["var(--sun)", "var(--pink)", "var(--teal)", "var(--cobalt)", "var(--violet)"];
  var KEY = "lcd-values-lived";
  var $ = function (id) { return document.getElementById(id); };
  var card = $("ins-card"), cur = -1;

  // enamel badges in the five module colours: [light, dark]
  var ENAMEL = [["#ffd166", "#b97c00"], ["#ff7aa8", "#a3134a"], ["#2fd1c3", "#00625b"], ["#7a90ff", "#1f33b8"], ["#b195ff", "#5326c2"]];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function star(cx, cy, R, r) {   // eight-point star
    var pts = [];
    for (var k = 0; k < 16; k++) { var a = Math.PI / 8 * k - Math.PI / 2, rr = k % 2 ? r : R; pts.push((cx + rr * Math.cos(a)).toFixed(1) + "," + (cy + rr * Math.sin(a)).toFixed(1)); }
    return pts.join(" ");
  }
  function badge(i) {
    var v = V[i], c = ENAMEL[i % ENAMEL.length], fs = Math.min(28, Math.floor(232 / Math.max(v.n.length, 1)));
    return '<svg viewBox="0 0 260 260" role="img" aria-label="' + esc(v.n) + ' badge"><defs>' +
      '<linearGradient id="vg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".35" stop-color="#e9bf62"/><stop offset=".6" stop-color="#b9822f"/><stop offset=".85" stop-color="#f1d184"/><stop offset="1" stop-color="#9b6a24"/></linearGradient>' +
      '<radialGradient id="ve" cx="45%" cy="35%"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></radialGradient></defs>' +
      '<polygon points="' + star(130, 130, 124, 104) + '" fill="url(#vg)"/>' +
      '<polygon points="' + star(130, 130, 114, 96) + '" fill="url(#ve)"/>' +
      '<circle cx="130" cy="130" r="80" fill="none" stroke="url(#vg)" stroke-width="2.5"/>' +
      '<circle cx="130" cy="130" r="74" fill="rgba(0,0,0,.18)"/>' +
      '<text x="130" y="104" text-anchor="middle" font-family="Figtree, sans-serif" font-size="11" font-weight="800" letter-spacing="2" fill="#fbe9b8">VALUE</text>' +
      '<text x="130" y="' + (139 + fs * 0.25).toFixed(0) + '" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-size="' + fs + '" font-weight="800" fill="#fff">' + esc(v.n) + "</text>" +
      '<text text-anchor="middle" font-family="Figtree, sans-serif" font-size="9" font-weight="700" letter-spacing="1.1" fill="#fbe9b8"><tspan x="130" y="168">LIFE COACHING</tspan><tspan x="130" y="180">DIPLOMA</tspan></text></svg>';
  }

  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }
  function load() { var a; try { a = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { a = []; } return a.filter(function (n) { return V.some(function (v) { return v.n === n; }); }); }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }

  function count() { $("ins-count").textContent = load().length; $("il-count").textContent = load().length; }

  function show(i, push) {
    cur = i; var v = V[i], lived = load().indexOf(v.n) > -1;
    card.hidden = false; $("ins-list").hidden = true; $("ins-main").hidden = false;
    card.style.setProperty("--c", COLS[i % COLS.length]);
    $("ins-badge").innerHTML = badge(i);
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

  var busy = false, reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("ins-go").addEventListener("click", function () {
    if (busy) return;
    var target = pick(), go = this;
    if (reduce) { show(target); card.scrollIntoView({ block: "start" }); return; }
    busy = true; go.disabled = true; var n = 0;
    (function tick() {   // a short shuffle through a few badges, then land on the chosen one
      if (n++ < 9) { show(pick(), false); card.classList.add("shuffling"); setTimeout(tick, 60 + n * 14); return; }
      card.classList.remove("shuffling"); show(target); busy = false; go.disabled = false;
      var top = card.getBoundingClientRect().top;
      if (top > innerHeight * 0.6 || top < 0) card.scrollIntoView({ behavior: "smooth", block: "start" });
    })();
  });

  $("ins-tick").addEventListener("click", function () {
    if (cur < 0) return;
    var a = load(), n = V[cur].n, at = a.indexOf(n);
    if (at > -1) a.splice(at, 1); else a.push(n);
    save(a); show(cur, false);
    if (at < 0) celebrate();
    if (at < 0) { var m = $("ins-well"); m.hidden = false; clearTimeout(m._t); m._t = setTimeout(function () { m.hidden = true; }, 2500); }
  });

  // confetti in the module colours, with gold stars, when a value is ticked (as on friendofallah.com)
  function celebrate() {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cv = document.createElement("canvas");
    cv.className = "lcd-confetti"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    var ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    var cols = ["#ffb703", "#ff4f8b", "#00a99d", "#3a5bff", "#8b5cf6", "#e9bf62"];
    var n = reduce ? 30 : Math.min(160, Math.round(W / 3)), P = [];
    for (var i = 0; i < n; i++) {
      var kind = i % 4 === 0 ? "star" : "piece";
      P.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 1.6,
               vy: 1.6 + Math.random() * 2.4, r: kind === "piece" ? 7 + Math.random() * 5 : 8 + Math.random() * 6,
               a: Math.random() * Math.PI * 2, va: (Math.random() - 0.5) * 0.2, w: Math.random() * Math.PI * 2,
               c: kind === "star" ? "#f1c95a" : cols[i % cols.length], k: kind });
    }
    function drawStar(p) {
      ctx.beginPath();
      for (var k = 0; k < 10; k++) { var rr = k % 2 ? p.r * 0.45 : p.r, an = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      ctx.closePath(); ctx.fillStyle = p.c; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = "#a8742a"; ctx.stroke();
    }
    var t0 = performance.now(), dur = reduce ? 1200 : 3200;
    (function frame(now) {
      var t = now - t0; ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = t > dur - 600 ? Math.max(0, (dur - t) / 600) : 1;
      P.forEach(function (p) {
        p.w += 0.05; p.x += p.vx + Math.sin(p.w) * 0.6; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
        if (p.k === "star") drawStar(p);
        else { ctx.fillStyle = p.c; ctx.scale(1, Math.abs(Math.cos(p.w * 2)) * 0.65 + 0.35); ctx.fillRect(-p.r / 2, -p.r * 0.35, p.r, p.r * 0.7); }
        ctx.restore();
      });
      if (t < dur) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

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
    b.addEventListener("click", function () { var d = b.closest("details"); if (d) d.open = false; show(+b.getAttribute("data-vi")); card.scrollIntoView({ behavior: "smooth", block: "start" }); });
  });

  count();
  var h = decodeURIComponent(location.hash.slice(1));
  if (h) for (var i = 0; i < V.length; i++) if (slug(V[i].n) === h) { show(i, false); break; }
})();
