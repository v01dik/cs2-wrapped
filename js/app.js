(function () {
  "use strict";
  var W = window.WRAPPED;
  var story = document.getElementById("story");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var soundOn = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function empty(v) { return v === undefined || v === null || v === ""; }

  /* ---------- screens and media ---------- */
  function screen(cls, mood) {
    var s = el("section", "screen " + cls);
    s.dataset.mood = mood;
    s.tabIndex = -1;
    var body = el("div", "body");
    s.appendChild(body);
    story.appendChild(s);
    return { s: s, body: body };
  }

  function still(parent, id) {
    var img = el("img");
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.onerror = function () { img.remove(); };
    img.src = id.indexOf("/") > -1 ? id : "media/posters/" + id + ".jpg";
    parent.appendChild(img);
    return img;
  }

  /* dimmed real frame behind a stat screen */
  function backdrop(sc, id) {
    var b = el("div", "backdrop");
    still(b, id);
    sc.s.insertBefore(b, sc.body);
  }

  /* phones get lighter 480p files */
  var phone = window.matchMedia("(max-width: 600px), (max-height: 560px) and (pointer: coarse)").matches;

  function clip(sc, id, label) {
    var glow = el("div", "glow");
    still(glow, id);
    sc.s.insertBefore(glow, sc.body);
    var box = el("div", "clip");
    var missing = el("span", "missing", "Клип ещё не готов");
    box.appendChild(missing);
    var poster = still(box, id);
    var v = el("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.preload = "none";
    v.tabIndex = -1;
    v.setAttribute("aria-label", label);
    v.dataset.src = "media/clips" + (phone ? "-m/" : "/") + id + ".mp4";
    var play = el("button", "play", "Смотреть");
    play.type = "button";
    play.hidden = true;
    play.addEventListener("click", function () {
      v.dataset.wanted = "1";
      load(v);
      v.play().catch(function () {});
    });
    v.addEventListener("error", function () {
      v.dataset.failed = "1";
      v.remove();
      play.remove();
    });
    v.addEventListener("playing", function () { box.classList.add("is-playing"); play.hidden = true; });
    v.addEventListener("loadeddata", function () { missing.remove(); });
    poster.addEventListener("load", function () { missing.remove(); });
    var full = el("button", "full", "Во весь экран");
    full.type = "button";
    full.addEventListener("click", function () {
      var open = v.requestFullscreen || v.webkitRequestFullscreen || v.webkitEnterFullscreen;
      if (!open) return;
      try { var done = open.call(v); if (done && done.catch) done.catch(function () {}); } catch (e) {}
    });
    v.addEventListener("error", function () { full.remove(); });
    add(box, v, play, full);
    sc.s.insertBefore(box, sc.body);
    sc.s.classList.add("has-clip");
  }

  function load(v) {
    if (!v.getAttribute("src") && !v.dataset.failed) { v.preload = "auto"; v.src = v.dataset.src; }
  }

  function chips(list) {
    var p = el("p", "chips");
    list.forEach(function (t) { if (!empty(t)) p.appendChild(el("span", null, t)); });
    return p;
  }
  function stat(value, label, cls) {
    var d = el("div", "stat" + (cls ? " " + cls : ""));
    add(d, el("b", null, value), el("span", null, label));
    return d;
  }
  function row(cls, items) {
    var d = el("div", cls);
    items.forEach(function (i) { d.appendChild(i); });
    return d;
  }

  /* ---------- sections ---------- */
  var sc;

  sc = screen("cover", "roast");
  clip(sc, "b-ghost", "Фрагмент записи матча");
  var btn = el("button", "cta", W.intro.button);
  btn.type = "button";
  btn.addEventListener("click", function () { go(1); });
  add(sc.body, el("p", "kicker", W.title), el("h1", null, W.intro.heading), el("p", "lead", W.intro.text), btn);

  var n = W.numbers;
  sc = screen("stats", "roast");
  backdrop(sc, "w-window");
  add(sc.body, el("h2", null, n.heading),
    row("trio", [stat(n.kills, "Убийства"), stat(n.deaths, "Смерти", "hot"), stat(n.assists, "Помощи")]),
    el("p", "lead", n.text), el("p", "small", n.note));

  var a = W.accuracy;
  sc = screen("stats", "roast");
  backdrop(sc, "b-awp2");
  add(sc.body, el("h2", null, a.heading), stat(a.percent + "%", "Точность", "giant hot"),
    el("p", "lead", a.text), el("blockquote", null, a.quote));

  var en = W.entry;
  sc = screen("stats", "roast");
  backdrop(sc, "w-midnade");
  add(sc.body, el("h2", null, en.heading),
    row("duo", [stat(en.kills, "Открыл ты"), stat(en.deaths, "Открыли тебя", "hot")]),
    el("p", "lead", en.text));

  var tr = W.traded;
  sc = screen("stats", "roast");
  backdrop(sc, "w-9hp");
  add(sc.body, el("h2", null, tr.heading), stat("7/50", "Разменяно", "giant hot"), el("p", "lead", tr.text));

  buildMaps();

  var worst = W.worst.items.slice().sort(function (x, y) { return y.place - x.place; });
  worst.forEach(function (it, i) {
    var s = screen("moment", "roast");
    clip(s, it.clip, it.title);
    if (i === 0) s.body.appendChild(el("p", "kicker", W.worst.heading));
    var head = el("div", "place");
    add(head, el("b", null, it.place), el("h2", null, it.title));
    add(s.body, head,
      chips([it.match, empty(it.round) ? null : "Раунд " + it.round, it.clock]),
      el("p", "lead", it.roast));
    var fix = el("p", "fix");
    add(fix, el("strong", null, "Как надо: "), document.createTextNode(it.fix));
    s.body.appendChild(fix);
  });

  var bo = W.worst.bonus;
  sc = screen("moment", "roast");
  clip(sc, bo.clip, bo.title);
  add(sc.body, el("h2", null, bo.title), chips([bo.match, "Раунд " + bo.round]), el("p", "lead", bo.roast));

  var tk = W.teamkills;
  sc = screen("stats", "roast");
  backdrop(sc, "w-kick");
  add(sc.body, el("h2", "big", tk.heading), el("p", "lead", tk.text));
  tk.items.forEach(function (it) {
    var s = screen("moment", "roast");
    if (it.clip) clip(s, it.clip, it.title);
    else {
      var box = el("div", "clip");
      still(box, "w-paraly");
      s.s.insertBefore(box, s.body);
      s.s.classList.add("has-clip");
    }
    add(s.body, el("h2", null, it.title), chips([it.match]), el("p", "lead", it.text));
  });

  var es = W.escape;
  sc = screen("stats", "roast");
  backdrop(sc, "w-tunnel");
  add(sc.body, el("h2", "big", es.heading), chips([es.match]),
    row("five", [stat(es.adr, "ADR"), stat(es.kast, "KAST"), stat(es.rounds, "Раундов"), stat(es.shots, "Выстрелов"), stat(es.hits, "Попаданий")]),
    el("p", "lead", es.text));

  var q = W.quotes;
  sc = screen("stats quotes", "roast");
  backdrop(sc, "b-defuse");
  var ul = el("ul");
  q.items.forEach(function (t) { var li = el("li"); li.appendChild(el("blockquote", null, t)); ul.appendChild(li); });
  add(sc.body, el("h2", null, q.heading), ul, el("p", "small", q.note));

  var b = W.best;
  sc = screen("stats", "best");
  backdrop(sc, "b-4k");
  add(sc.body, el("h2", "big", b.heading), el("p", "lead", b.text));
  b.items.forEach(function (it) {
    var s = screen("moment", "best");
    clip(s, it.clip, it.title);
    add(s.body, el("h2", null, it.title), chips([it.match]), el("p", "lead", it.text));
  });

  var tf = W.twofaces;
  sc = screen("faces", "serious");
  function face(d, img, cls) {
    var f = el("div", "face " + cls);
    var pic = el("div", "face-pic");
    still(pic, img);
    var dl = el("dl");
    [["K/D", d.kd], ["ADR", d.adr], ["KAST", d.kast]].forEach(function (p) {
      var w = el("div");
      add(w, el("dt", null, p[0]), el("dd", null, p[1]));
      dl.appendChild(w);
    });
    add(f, pic, el("h3", null, d.match), dl, el("p", "small", d.entry));
    return f;
  }
  add(sc.body, el("h2", null, tf.heading),
    row("pair", [face(tf.good, "media/maps/mirage.png", "good"), face(tf.bad, "w-paraly", "bad")]),
    el("p", "lead", tf.text));

  var se = W.serious;
  sc = screen("serious", "serious");
  var errs = el("ol", "errors");
  se.errors.forEach(function (e) {
    var li = el("li");
    add(li, el("h3", null, e.title), el("p", null, e.proof));
    errs.appendChild(li);
  });
  var plan = el("ol", "plan");
  se.plan.forEach(function (p) {
    var li = el("li");
    add(li, el("b", null, p.days), el("span", null, p.task));
    plan.appendChild(li);
  });
  add(sc.body, el("h2", "big", se.heading), errs, el("p", "per-day", se.perDay), plan);

  var f = W.final;
  sc = screen("final", "roast");
  var card = el("div", "card");
  var pic = el("div", "card-pic");
  still(pic, "b-4k");
  var tags = el("ul", "tags");
  f.stats.forEach(function (t) { tags.appendChild(el("li", null, t)); });
  var txt = el("div", "card-text");
  add(txt, el("p", "kicker", W.player + " · " + W.title), el("h2", null, f.heading), tags, el("p", "lead", f.text), el("p", "small", W.source));
  add(card, pic, txt);
  var again = el("button", "ghost", "Сначала");
  again.type = "button";
  again.addEventListener("click", function () { go(0); });
  add(sc.body, card, again);

  /* ---------- map ---------- */
  function buildMaps() {
    var m = W.maps;
    var s = screen("maps", "roast");
    var names = { mirage: "Mirage", dust2: "Dust2", nuke: "Nuke", nuke_lower: "Nuke, низ" };
    var groups = collect(window.DEATHS);
    var keys = Object.keys(names).filter(function (k) { return groups[k] && groups[k].length; });
    if (!keys.length) keys = ["mirage", "dust2", "nuke"];

    var tabs = el("div", "tabs");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Карта");
    var radar = el("div", "radar");
    var info = el("div", "info");
    var roast = el("p", "lead");
    info.setAttribute("aria-live", "polite");
    add(s.body, el("h2", null, m.heading), tabs, roast, row("mapwrap", [radar, info]), el("p", "small", m.note));

    function show(key) {
      Array.prototype.forEach.call(tabs.children, function (t) {
        t.setAttribute("aria-pressed", String(t.dataset.key === key));
      });
      radar.textContent = "";
      info.textContent = "";
      var img = el("img");
      img.alt = "Радар карты " + names[key];
      img.onerror = function () { img.remove(); radar.classList.add("no-img"); };
      radar.classList.remove("no-img");
      img.src = "media/maps/" + key + ".png";
      radar.appendChild(img);
      var list = groups[key] || [];
      roast.textContent = (m.texts && m.texts[key]) || "";
      list.forEach(function (d, i) {
        var dot = el("button", "dot");
        dot.type = "button";
        dot.style.left = clamp(d.x) * 100 + "%";
        dot.style.top = clamp(d.y) * 100 + "%";
        dot.setAttribute("aria-label", "Смерть " + (i + 1) + (d.callout ? ": " + d.callout : ""));
        dot.setAttribute("aria-pressed", "false");
        /* keyboard only: taps go to the nearest dot, see radar.onclick */
        dot.addEventListener("click", function (e) { if (!e.detail) pick(d, dot); });
        radar.appendChild(dot);
      });
      radar.onclick = function (e) {
        if (!e.detail || !list.length) return;
        var b = radar.getBoundingClientRect(), best = 0, min = Infinity;
        list.forEach(function (d, i) {
          var gap = Math.hypot(d.x * b.width - (e.clientX - b.left), d.y * b.height - (e.clientY - b.top));
          if (gap < min) { min = gap; best = i; }
        });
        if (min < 44) pick(list[best], radar.querySelectorAll(".dot")[best]);
      };
      var first = radar.querySelector(".dot");
      if (first) pick(list[0], first);
      else info.appendChild(el("p", null, "Точек пока нет"));
    }

    function pick(d, dot) {
      Array.prototype.forEach.call(radar.querySelectorAll(".dot"), function (x) {
        x.setAttribute("aria-pressed", String(x === dot));
      });
      info.textContent = "";
      if (d.callout) info.appendChild(el("h3", null, d.callout));
      var dl = el("dl");
      [["Матч", d.match], ["Раунд", d.round], ["Счёт", d.round_score], ["Убийца", d.killer], ["Оружие", d.weapon],
       ["Сторона", d.side]].forEach(function (p) {
        if (empty(p[1])) return;
        var w = el("div");
        add(w, el("dt", null, p[0]), el("dd", null, p[1]));
        dl.appendChild(w);
      });
      info.appendChild(dl);
    }

    keys.forEach(function (k) {
      var t = el("button", null, names[k]);
      t.type = "button";
      t.dataset.key = k;
      var count = (groups[k] || []).length;
      if (count) t.appendChild(el("i", null, count));
      t.addEventListener("click", function () { show(k); });
      tabs.appendChild(t);
    });
    show(keys[0]);
  }

  function clamp(v) { return Math.min(0.97, Math.max(0.03, v)); }

  /* accepts {map:[...]}, {maps:{mirage:[...]}}, {points:[{map:"mirage"}]} or a bare array */
  function collect(data) {
    var out = {};
    (function walk(node, key) {
      if (Array.isArray(node)) { node.forEach(function (i) { walk(i, key); }); return; }
      if (!node || typeof node !== "object") return;
      if (typeof node.x === "number" && typeof node.y === "number") {
        var name = norm(typeof node.map === "string" ? node.map : key) || norm(node.match);
        if (name === "nuke" && /lower|низ/i.test(node.level || node.radar || "")) name = "nuke_lower";
        if (name) (out[name] = out[name] || []).push(node);
        return;
      }
      var own = norm(node.name || (typeof node.map === "string" ? node.map : "")) || key;
      Object.keys(node).forEach(function (k) { walk(node[k], norm(k) || own); });
    })(data, "");
    return out;
  }
  function norm(v) {
    var t = String(v || "").toLowerCase();
    if (/nuke.*(lower|низ)/.test(t)) return "nuke_lower";
    var hit = t.match(/mirage|dust ?2|nuke/);
    return hit ? hit[0].replace(" ", "") : "";
  }

  /* ---------- progress, navigation, playback ---------- */
  var screens = Array.prototype.slice.call(story.children);
  var progress = document.getElementById("progress");
  var counter = document.getElementById("counter");
  var soundBtn = document.getElementById("sound");
  var current = 0;
  screens.forEach(function () { progress.appendChild(el("i")); });

  function setCurrent(i) {
    current = i;
    Array.prototype.forEach.call(progress.children, function (seg, k) { seg.className = k <= i ? "on" : ""; });
    counter.textContent = (i + 1) + " / " + screens.length;
    document.body.dataset.mood = screens[i].dataset.mood;
    syncVideos();
  }

  function go(i) {
    i = Math.max(0, Math.min(screens.length - 1, i));
    screens[i].scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    screens[i].focus({ preventScroll: true });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var mid = window.innerHeight * 0.45, i = 0;
      for (var k = 0; k < screens.length; k++) if (screens[k].getBoundingClientRect().top <= mid) i = k;
      if (i !== current) setCurrent(i); else syncVideos();
    });
  }

  function syncVideos() {
    screens.forEach(function (s, k) {
      var v = s.querySelector("video");
      if (!v) return;
      if (k === current || k === current + 1) load(v);
      else if (Math.abs(k - current) > 2 && v.getAttribute("src")) {
        /* free the decoder: phones allow only a few */
        v.pause(); v.removeAttribute("src"); v.load();
        v.parentNode.classList.remove("is-playing");
      }
      var box = v.parentNode.getBoundingClientRect();
      var seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
      var visible = k === current && seen > box.height * 0.4 && !document.hidden;
      var play = s.querySelector(".play");
      var auto = !reduce.matches || v.dataset.wanted;
      v.muted = !(soundOn && visible);
      if (visible && auto) {
        if (v.paused) v.play().catch(function () { if (play) play.hidden = false; });
      } else {
        if (!v.paused) v.pause();
        if (play) play.hidden = !(visible && !auto);
      }
    });
  }

  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? "Звук вкл" : "Звук выкл";
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    syncVideos();
  });

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var onControl = /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(e.target.tagName);
    var dir = 0;
    if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "ArrowRight" || (e.key === " " && !onControl && !e.shiftKey)) dir = 1;
    else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "ArrowLeft" || (e.key === " " && !onControl && e.shiftKey)) dir = -1;
    else if (e.key === "Home") { e.preventDefault(); go(0); return; }
    else if (e.key === "End") { e.preventDefault(); go(screens.length - 1); return; }
    if (!dir) return;
    /* tall screens scroll natively until their edge is reached */
    var r = screens[current].getBoundingClientRect(), h = window.innerHeight;
    if ((dir > 0 && r.bottom > h + 8) || (dir < 0 && r.top < -8)) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") window.scrollBy(0, dir * h * 0.8);
      return;
    }
    e.preventDefault();
    go(current + dir);
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  document.addEventListener("visibilitychange", syncVideos);
  setCurrent(0);
  onScroll();
})();
