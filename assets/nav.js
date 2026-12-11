/* =========================================================
   nav.js — Barre de navigation commune + widgets partagés
   À inclure sur chaque page : <script src="<chemin>/assets/nav.js"></script>
   Fournit : menu « Cours » commun, sélecteur de couleur d'accent,
   minuteur Pomodoro flottant, et améliorations d'accessibilité.
   Se style tout seul (indépendant du CSS de la page).
   ========================================================= */
(function () {
  "use strict";
  var cs = document.currentScript;
  var root = cs ? cs.src.replace(/assets\/nav\.js(\?.*)?$/, "") : "";

  /* ---------- Styles injectés une seule fois ---------- */
  var css = `
  .xnav{position:relative;display:flex;align-items:center}
  .brand-home{display:inline-flex;align-items:center;text-decoration:none;color:inherit;border-radius:10px;transition:.15s}
  .brand-home:hover{opacity:.9}
  .brand-home:hover .logo{transform:scale(1.08)}
  .brand-home .logo{transition:transform .15s}
  .brand-home:focus-visible{outline:2px solid var(--xacc);outline-offset:3px}
  .xnav-btn{cursor:pointer;border:1px solid var(--xline);background:var(--xcard);color:var(--xtext);
    padding:8px 13px;border-radius:9px;font-size:14px;font-family:inherit;display:inline-flex;align-items:center;gap:6px;transition:.15s}
  .xnav-btn:hover{border-color:var(--xacc)}
  .xnav-menu{position:absolute;top:calc(100% + 8px);left:0;z-index:200;min-width:232px;max-width:calc(100vw - 24px);
    background:var(--xcard);border:1px solid var(--xline);border-radius:12px;box-shadow:0 16px 44px rgba(0,0,0,.4);
    padding:6px;display:none;flex-direction:column;gap:1px;
    max-height:calc(100vh - 74px);max-height:calc(100dvh - 74px);overflow-y:auto;overscroll-behavior:contain;
    -webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:var(--xline) transparent}
  .xnav-menu::-webkit-scrollbar{width:8px}
  .xnav-menu::-webkit-scrollbar-thumb{background:var(--xline);border-radius:8px}
  .xnav-menu::-webkit-scrollbar-track{background:transparent}
  .xnav-menu.open{display:flex}
  .xnav-menu a{display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:9px;color:var(--xtext);
    text-decoration:none;font-size:14px;line-height:1.2}
  .xnav-menu a:hover{background:var(--xelev)}
  .xnav-sep{height:1px;background:var(--xline);margin:5px 2px}
  .xnav-lbl{position:sticky;top:-6px;background:var(--xcard);font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:var(--xmuted);padding:5px 11px 3px;font-weight:700}
  .xnav-acc{display:flex;gap:6px;padding:3px 11px 6px;flex-wrap:wrap}
  .xnav-sw{width:20px;height:20px;border-radius:50%;cursor:pointer;border:2px solid transparent;transition:.12s}
  .xnav-sw:hover{transform:scale(1.15)}
  .xnav-sw.on{border-color:var(--xtext)}
  /* Pomodoro flottant */
  .pomo{position:fixed;left:18px;bottom:18px;z-index:60;
    left:max(18px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));font-family:inherit}
  .pomo-fab{width:46px;height:46px;border-radius:50%;border:1px solid var(--xline);cursor:pointer;
    background:var(--xcard);color:var(--xtext);font-size:20px;box-shadow:0 8px 24px rgba(0,0,0,.35);transition:.15s}
  .pomo-fab:hover{border-color:var(--xacc)}
  .pomo-fab.run{background:linear-gradient(135deg,#ff6b4a,#ff3b3b);color:#fff;border-color:transparent}
  .pomo-panel{position:absolute;left:0;bottom:56px;width:210px;background:var(--xcard);border:1px solid var(--xline);
    border-radius:14px;box-shadow:0 16px 44px rgba(0,0,0,.4);padding:14px;display:none}
  .pomo-panel.open{display:block}
  .pomo-time{font-size:40px;font-weight:800;text-align:center;color:var(--xtext);font-variant-numeric:tabular-nums;letter-spacing:1px}
  .pomo-mode{text-align:center;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:var(--xmuted);margin-bottom:8px}
  .pomo-row{display:flex;gap:7px;margin-top:10px}
  .pomo-row button{flex:1;cursor:pointer;border:1px solid var(--xline);background:var(--xelev);color:var(--xtext);
    padding:8px;border-radius:9px;font-size:13px;font-family:inherit}
  .pomo-row button:hover{border-color:var(--xacc)}
  .pomo-row button.primary{background:var(--xacc);color:#07121f;border-color:transparent;font-weight:700}
  .pomo-guard{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12.5px;color:var(--xtext);cursor:pointer;min-height:28px}
  .pomo-guard input{width:18px;height:18px;accent-color:var(--xacc);flex:none}
  .pomo-note{margin:6px 0 0;font-size:11.5px;line-height:1.4;color:var(--xmuted)}
  .xskip{position:absolute;left:-999px;top:0;z-index:300;background:var(--xacc);color:#07121f;padding:10px 16px;border-radius:0 0 10px 0;font-weight:700;text-decoration:none}
  .xskip:focus{left:0}
  :focus-visible{outline:2px solid var(--xacc);outline-offset:2px}
  @media (max-width:560px){ .xnav-btn span.lbl{display:none} .pomo-fab{width:42px;height:42px;font-size:18px} }
  /* ---------- Réglages iPhone / iOS Safari (sans effet ailleurs) ---------- */
  html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
  a,button,summary,label,select,input,textarea{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
  /* iOS zoome la page au focus d'un champ dont la police est < 16 px */
  @supports (-webkit-touch-callout:none){
    input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=button]):not([type=submit]),
    select,textarea{font-size:16px !important}
    body{background-attachment:scroll !important}
  }
  /* Paysage : l'encoche / les coins arrondis ne doivent pas rogner le contenu */
  @media (orientation:landscape){
    body{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}
  }
  /* « overflow-x:hidden » sur html ET body casse position:sticky : clip n'ouvre pas de conteneur de défilement */
  @media (max-width:560px){ body{overflow-x:clip} }
  `;
  // Variables thème-agnostiques (fixées selon data-theme)
  var vars = `
  :root{--xbg:#12141c;--xcard:#1b1f2c;--xelev:#262c3d;--xline:#2f3650;--xtext:#eaeefc;--xmuted:#8891b4;--xacc:#6c8cff}
  :root[data-theme="light"]{--xbg:#fff;--xcard:#fff;--xelev:#eef1ff;--xline:#dbe1f5;--xtext:#161a2e;--xmuted:#5c6488;--xacc:#4169e1}
  `;
  var st = document.createElement("style");
  st.textContent = vars + css;
  document.head.appendChild(st);

  /* ---------- PWA : manifest + thème + service worker ---------- */
  (function pwa() {
    if (!document.querySelector('link[rel="manifest"]')) {
      var m = document.createElement("link");
      m.rel = "manifest"; m.href = root + "manifest.webmanifest";
      document.head.appendChild(m);
    }
    // iOS n'accepte pas le SVG pour l'icône d'écran d'accueil : PNG 180×180 obligatoire
    if (!document.querySelector('link[rel="apple-touch-icon"]')) {
      var at = document.createElement("link");
      at.rel = "apple-touch-icon"; at.href = root + "assets/apple-touch-icon.png";
      at.setAttribute("sizes", "180x180");
      document.head.appendChild(at);
    }
    // Mode « application » iOS (Ajouter à l'écran d'accueil) : barre d'état opaque
    // (le contenu ne passe pas sous l'heure/batterie) + titre propre sous l'icône.
    [["apple-mobile-web-app-capable", "yes"],
     ["mobile-web-app-capable", "yes"],
     ["apple-mobile-web-app-status-bar-style", "black"],
     ["apple-mobile-web-app-title", "Cours ESGI"],
     ["format-detection", "telephone=no"]].forEach(function (p) {
      if (document.querySelector('meta[name="' + p[0] + '"]')) return;
      var mt = document.createElement("meta");
      mt.name = p[0]; mt.content = p[1];
      document.head.appendChild(mt);
    });
    var canSW = ("serviceWorker" in navigator) &&
      (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1");
    if (canSW) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register(root + "sw.js").catch(function () {});
      });
    }
  })();

  /* ---------- Accent personnalisé (appliqué partout) ---------- */
  var ACCENTS = [
    { name: "Défaut", v: "" },
    { name: "Bleu", v: "#6c8cff" },
    { name: "Émeraude", v: "#27e0b0" },
    { name: "Orange", v: "#ff8a3d" },
    { name: "Violet", v: "#b98cff" },
    { name: "Rose", v: "#ff6b9d" },
    { name: "Cyan", v: "#38bdf8" },
  ];
  var ACC_KEY = "esgi-accent";
  function applyAccent(v) {
    var el = document.documentElement;
    ["--primary", "--acc", "--accent-1"].forEach(function (p) {
      if (v) el.style.setProperty(p, v); else el.style.removeProperty(p);
    });
    el.style.setProperty("--xacc", v || (el.getAttribute("data-theme") === "light" ? "#4169e1" : "#6c8cff"));
  }
  applyAccent(localStorage.getItem(ACC_KEY) || "");

  /* ---------- Jours d'activité (pour la heatmap du portail) ---------- */
  (function recordActiveDay() {
    try {
      var k = "esgi-active-days";
      var d = new Date();
      var key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      var days = JSON.parse(localStorage.getItem(k)) || {};
      days[key] = (days[key] || 0) + 1;
      localStorage.setItem(k, JSON.stringify(days));
    } catch (e) {}
  })();

  /* ---------- Lien d'évitement (accessibilité) ---------- */
  var skip = document.createElement("a");
  skip.className = "xskip";
  skip.href = "#";
  skip.textContent = "Aller au contenu";
  skip.addEventListener("click", function (e) {
    e.preventDefault();
    var main = document.querySelector("main, .wrap, .section, .rm, .guide") || document.body;
    main.setAttribute("tabindex", "-1");
    main.focus();
    main.scrollIntoView();
  });
  document.body.insertBefore(skip, document.body.firstChild);

  /* ---------- Menu « Cours » commun ---------- */
  function loadOnce(ready, attr, src, cb) {
    if (ready()) return cb();
    var existing = document.querySelector("script[" + attr + "]");
    if (existing) { existing.addEventListener("load", cb); existing.addEventListener("error", cb); return; }
    var s = document.createElement("script");
    s.src = root + src;
    s.setAttribute(attr, "1");
    s.onload = cb; s.onerror = cb;
    document.head.appendChild(s);
  }
  function ensureManifest(cb) {
    loadOnce(function () { return !!window.COURS; }, "data-cours-manifest", "matieres/cours.js", cb);
  }
  // Catalogue « Compétences pro » : sert à ranger les cours courts à part des grandes matières.
  function ensureSkills(cb) {
    loadOnce(function () { return !!window.COMPETENCES; }, "data-skills-manifest", "matieres/competences.js", cb);
  }
  function skillCodes() {
    var set = {};
    ((window.COMPETENCES && window.COMPETENCES.categories) || []).forEach(function (c) {
      (c.courses || []).forEach(function (k) { if (k.code) set[String(k.code).toUpperCase()] = 1; });
    });
    return set;
  }
  function manifestFolder(s) {
    var mods = (s && s.modules) || [];
    for (var i = 0; i < mods.length; i++) {
      var f = mods[i] && mods[i].file;
      if (typeof f === "string") { var m = f.match(/^\.?\/?(?:Cours|matieres)\/([^\/]+)\/(?:md|fiches)\//); if (m) return "matieres/" + m[1]; }
    }
    // Matière codée déclarée seulement pour son antisèche : dossier déduit de `page`.
    var pm = s && typeof s.page === "string" && s.page.match(/^\.?\/?(matieres\/[^\/]+)\//);
    return pm ? pm[1] : null;
  }
  function codedFolderSet() {
    var set = {};
    items.forEach(function (it) {
      if (it.h) { var m = it.h.match(/(matieres\/[^\/]+)\/index\.html(?:[?#].*)?$/); if (m) set[m[1]] = it.h; }
    });
    return set;
  }
  function addManifestToMenu(menu) {
    ensureManifest(function () { ensureSkills(function () {
      if (!window.COURS || !Array.isArray(window.COURS.subjects)) return;
      var anchor = menu.querySelector('a[href*="matieres/python/index"]');
      if (!anchor) anchor = menu.querySelector('.xnav-lbl');
      if (!anchor) return;
      var proAnchor = menu.querySelector('a[href$="competences.html"]');
      var coded = codedFolderSet();
      var skills = skillCodes();
      var big = "", pro = "";
      window.COURS.subjects
        .filter(function (s) { return (s.modules && s.modules.length) || s.page; })
        .forEach(function (s) {
          var folder = manifestFolder(s);
          // Une matière codée sur-mesure existe déjà dans le menu : on ne double pas.
          if (folder && coded[folder]) return;
          var href = s.page ? (root + s.page) : (root + "cours.html?c=" + encodeURIComponent(s.code));
          var a = '<a href="' + href + '"><span>' + (s.emoji || "📘") + "</span> " + s.name + "</a>";
          if (proAnchor && skills[String(s.code).toUpperCase()]) pro += a; else big += a;
        });
      if (big) anchor.insertAdjacentHTML("afterend", big);
      if (pro) proAnchor.insertAdjacentHTML("afterend", pro);
    }); });
  }

  function addManifestCheatsheets(menu) {
    ensureManifest(function () {
      if (!window.COURS || !Array.isArray(window.COURS.subjects)) return;
      var labels = Array.prototype.slice.call(menu.querySelectorAll(".xnav-lbl"));
      var anchor = labels.filter(function (l) { return l.textContent.trim() === "Antisèches"; })[0];
      if (!anchor) return;
      // Chemins d'antisèches codées déjà présentes dans le menu (pour ne pas doubler).
      var coded = {};
      Array.prototype.slice.call(menu.querySelectorAll("a")).forEach(function (a) {
        if (/aide-memoire\.html|cheatsheet-/.test(a.getAttribute("href") || "")) coded[a.getAttribute("href")] = 1;
      });
      var frag = window.COURS.subjects
        .filter(function (s) { return s.aide || (s.fiches && s.fiches.length); })
        .map(function (s) {
          var base = root + "aide.html?c=" + encodeURIComponent(s.code);
          var html = s.aide ? '<a href="' + base + '"><span>' + (s.emoji || "⚡") + "</span> Antisèche " + s.name + "</a>" : "";
          (s.fiches || []).forEach(function (f) {
            html += '<a href="' + base + "&f=" + encodeURIComponent(f.id) + '"><span>' + (f.emoji || "📄") + "</span> " + f.title + "</a>";
          });
          return html;
        }).join("");
      if (frag) anchor.insertAdjacentHTML("afterend", frag);
    });
  }

  var items = [
    { e: "🏠", t: "Accueil", h: root + "index.html" },
    { sep: 1 },
    { lbl: "Matières" },
    { e: "∑", t: "Mathématiques", h: root + "matieres/mathematiques/index.html" },
    { e: "🐍", t: "Python & Data Science", h: root + "matieres/python/index.html" },
    { e: "🧮", t: "Bases de données (SQL)", h: root + "matieres/sql/index.html" },
    { sep: 1 },
    { lbl: "Compétences pro" },
    { e: "💼", t: "Catalogue complet", h: root + "competences.html" },
    { sep: 1 },
    { lbl: "Antisèches" },
    { e: "∑", t: "Aide-mémoire maths (interactif)", h: root + "matieres/mathematiques/aide-memoire.html" },
    { e: "🐍", t: "Aide-mémoire Python (interactif)", h: root + "matieres/python/aide-memoire.html" },
    { e: "🦀", t: "Aide-mémoire Rust (interactif)", h: root + "matieres/rust/cheatsheet-rust.html" },
    { sep: 1 },
    { lbl: "Outils" },
    { e: "🗂️", t: "Flashcards", h: root + "flashcards.html" },
    { e: "🎯", t: "Quiz adaptatif", h: root + "quiz.html" },
    { e: "🧪", t: "Labo (visualisations)", h: root + "labo.html" },
    { e: "🚀", t: "Améliorations", h: root + "ameliorations.html" },
    { e: "⚙️", t: "À configurer", h: root + "parametrage.html" },
  ];
  var menuHTML = items.map(function (it) {
    if (it.sep) return '<div class="xnav-sep"></div>';
    if (it.lbl) return '<div class="xnav-lbl">' + it.lbl + "</div>";
    return '<a href="' + it.h + '"><span>' + it.e + "</span> " + it.t + "</a>";
  }).join("");
  var accHTML = '<div class="xnav-sep"></div><div class="xnav-lbl">🎨 Couleur d\'accent</div><div class="xnav-acc">' +
    ACCENTS.map(function (a) {
      var cur = localStorage.getItem(ACC_KEY) || "";
      var on = cur === a.v ? " on" : "";
      var bg = a.v || "linear-gradient(135deg,#6c8cff,#27e0b0)";
      return '<span class="xnav-sw' + on + '" title="' + a.name + '" data-acc="' + a.v + '" style="background:' + bg + '"></span>';
    }).join("") + "</div>";

  var mount = document.querySelector(".topbar, header.top, .top, .topbar-m");

  // Logo cliquable : retour à l'accueil du site depuis n'importe quelle page
  // (fonctionne aussi pour les mises en page « sidebar » où le logo est hors topbar).
  var brand = document.querySelector(".brand");
  if (brand && brand.tagName !== "A" && !brand.closest("a")) {
    var home = document.createElement("a");
    home.className = "brand-home";
    home.href = root + "index.html";
    home.title = "Retour à l'accueil";
    home.setAttribute("aria-label", "Retour à l'accueil");
    brand.parentNode.insertBefore(home, brand);
    home.appendChild(brand);
  }

  if (mount) {
    var xnav = document.createElement("div");
    xnav.className = "xnav";
    xnav.innerHTML =
      '<button class="xnav-btn" id="xnavBtn" aria-haspopup="true" aria-expanded="false">📚 <span class="lbl">Cours</span> ▾</button>' +
      '<div class="xnav-menu" id="xnavMenu" role="menu">' + menuHTML + accHTML + "</div>";
    var spacer = mount.querySelector(".spacer");
    if (spacer) mount.insertBefore(xnav, spacer);
    else mount.appendChild(xnav);

    var btn = xnav.querySelector("#xnavBtn");
    var menu = xnav.querySelector("#xnavMenu");
    function sizeMenu() {
      // Reset avant mesure
      menu.style.maxHeight = "none";
      menu.style.left = "0px";
      var margin = 12;
      var r = menu.getBoundingClientRect();
      // Hauteur disponible (défilement interne si besoin)
      var avail = window.innerHeight - r.top - margin;
      menu.style.maxHeight = Math.max(160, avail) + "px";
      // Clamp horizontal : empêcher le débordement à droite puis à gauche
      var overR = r.right - (window.innerWidth - margin);
      if (overR > 0) menu.style.left = (-overR) + "px";
      var r2 = menu.getBoundingClientRect();
      if (r2.left < margin) menu.style.left = (parseFloat(menu.style.left) + (margin - r2.left)) + "px";
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) sizeMenu();
    });
    window.addEventListener("resize", function () {
      if (menu.classList.contains("open")) sizeMenu();
    });
    document.addEventListener("click", function (e) {
      if (!xnav.contains(e.target)) menu.classList.remove("open");
    });
    menu.querySelectorAll(".xnav-sw").forEach(function (sw) {
      sw.addEventListener("click", function () {
        var v = sw.getAttribute("data-acc");
        localStorage.setItem(ACC_KEY, v);
        applyAccent(v);
        menu.querySelectorAll(".xnav-sw").forEach(function (o) { o.classList.remove("on"); });
        sw.classList.add("on");
      });
    });
    addManifestToMenu(menu);
    addManifestCheatsheets(menu);
  }

  /* ---------- Minuteur Pomodoro flottant ---------- */
  var WORK = 25 * 60, BREAK = 5 * 60;
  var remaining = WORK, mode = "Travail", timer = null;
  function fmt(s) { return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
  var pomo = document.createElement("div");
  pomo.className = "pomo no-print";
  pomo.innerHTML =
    '<div class="pomo-panel" id="pomoPanel">' +
    '<div class="pomo-time" id="pomoTime">25:00</div>' +
    '<div class="pomo-mode" id="pomoMode">Travail</div>' +
    '<div class="pomo-row"><button class="primary" id="pomoToggle">▶ Démarrer</button><button id="pomoReset">↺</button></div>' +
    '<div class="pomo-row"><button id="pomoWork">25 min</button><button id="pomoBreak">Pause 5</button></div>' +
    '<label class="pomo-guard"><input type="checkbox" id="pomoGuard"> 🔔 Alerte bruyante si je quitte la page</label>' +
    '<div class="pomo-row"><button id="pomoTest">🔊 Tester l\'alerte</button></div>' +
    '<p class="pomo-note" id="pomoNote"></p>' +
    "</div>" +
    '<button class="pomo-fab" id="pomoFab" title="Minuteur Pomodoro" aria-label="Minuteur Pomodoro">🍅</button>';
  document.body.appendChild(pomo);
  var fab = pomo.querySelector("#pomoFab"), panel = pomo.querySelector("#pomoPanel");
  var timeEl = pomo.querySelector("#pomoTime"), modeEl = pomo.querySelector("#pomoMode");
  var toggle = pomo.querySelector("#pomoToggle");
  /* Alerte anti-distraction : quand on quitte la page en pleine période de travail,
     sirène + voix + notification (vibration, reste affichée) 15 s après, puis toutes les 3 min. */
  var GUARD_KEY = "esgi-pomo-guard", GUARD_EVERY = 3 * 60 * 1000, GUARD_GRACE = 15 * 1000;
  var guardOn = true, guardGrace = null, guardTimer = null, flashTimer = null, alarmCtx = null, endAt = 0;
  var baseTitle = document.title;
  var guardBox = pomo.querySelector("#pomoGuard"), noteEl = pomo.querySelector("#pomoNote");
  try { guardOn = localStorage.getItem(GUARD_KEY) !== "0"; } catch (e) {}
  guardBox.checked = guardOn;
  function canNotify() { return "Notification" in window; }
  function paintNote() {
    var m = "";
    if (guardOn) {
      if (!canNotify()) m = "Notifications indisponibles ici : sirène et voix seulement.";
      else if (Notification.permission === "denied") m = "Notifications bloquées dans le navigateur : sirène et voix seulement.";
      else if (Notification.permission === "default") m = "Autorise les notifications au prochain clic sur Démarrer.";
      else m = "Actif pendant le Travail. Garde cet onglet ouvert en arrière-plan.";
    }
    noteEl.textContent = m;
  }
  function unlockAlert() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { if (!alarmCtx) alarmCtx = new AC(); if (alarmCtx.state === "suspended") alarmCtx.resume(); }
    } catch (e) {}
    if (canNotify() && Notification.permission === "default") {
      try { var r = Notification.requestPermission(paintNote); if (r && r.then) r.then(paintNote); } catch (e) {}
    }
    paintNote();
  }
  function siren(sec) {
    if (!alarmCtx) return;
    try {
      var t0 = alarmCtx.currentTime, o = alarmCtx.createOscillator(), g = alarmCtx.createGain();
      o.type = "square"; g.gain.value = 0.9;
      for (var i = 0; i < sec * 4; i++) o.frequency.setValueAtTime(i % 2 ? 660 : 1040, t0 + i * 0.25);
      o.connect(g); g.connect(alarmCtx.destination);
      o.start(t0); o.stop(t0 + sec);
    } catch (e) {}
  }
  function speak(txt) {
    try {
      var u = new SpeechSynthesisUtterance(txt);
      u.lang = "fr-FR"; u.volume = 1; u.rate = 1.05;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) {}
  }
  function pushNotif(title, body) {
    if (!canNotify() || Notification.permission !== "granted") return;
    var opts = { body: body, icon: root + "assets/icon-192.png", tag: "pomo-guard", renotify: true,
                 requireInteraction: true, silent: false, vibrate: [500, 150, 500, 150, 500, 150, 900] };
    function direct() {
      try { var n = new Notification(title, opts); n.onclick = function () { window.focus(); n.close(); }; } catch (e) {}
    }
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg && reg.showNotification) reg.showNotification(title, opts).catch(direct); else direct();
      }).catch(direct);
    } else direct();
  }
  function closeNotifs() {
    try {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg) reg.getNotifications({ tag: "pomo-guard" }).then(function (l) { l.forEach(function (n) { n.close(); }); });
      });
    } catch (e) {}
  }
  function nag() {
    siren(4);
    speak("Reviens travailler ! Il reste " + Math.ceil(remaining / 60) + " minutes de concentration.");
    pushNotif("🍅 Reviens te concentrer !", "Tu as quitté la page : il reste " + fmt(remaining) + " de travail. Retourne réviser !");
  }
  function guardActive() { return guardOn && timer && mode === "Travail"; }
  function clearGuard() {
    clearTimeout(guardGrace); clearInterval(guardTimer); clearInterval(flashTimer);
    guardGrace = guardTimer = flashTimer = null;
    document.title = baseTitle;
    try { speechSynthesis.cancel(); } catch (e) {}
    closeNotifs();
  }
  function startGuard() {
    clearGuard();
    if (!guardActive()) return;
    guardGrace = setTimeout(function () {
      if (!guardActive() || !document.hidden) return;
      nag();
      var on = false;
      flashTimer = setInterval(function () { on = !on; document.title = on ? "🍅 REVIENS ! " + fmt(remaining) : baseTitle; }, 1000);
      guardTimer = setInterval(function () { if (guardActive() && document.hidden) nag(); else clearGuard(); }, GUARD_EVERY);
    }, GUARD_GRACE);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) startGuard();
    else { clearGuard(); if (timer) tick(); }
  });
  guardBox.addEventListener("change", function () {
    guardOn = guardBox.checked;
    try { localStorage.setItem(GUARD_KEY, guardOn ? "1" : "0"); } catch (e) {}
    if (guardOn) unlockAlert(); else clearGuard();
    paintNote();
  });
  pomo.querySelector("#pomoTest").addEventListener("click", function () {
    unlockAlert(); siren(2); speak("Reviens travailler !");
    pushNotif("🍅 Test de l'alerte", "Voilà à quoi ressemblera la notification quand tu quitteras la page.");
    setTimeout(closeNotifs, 6000);
  });

  function paint() { timeEl.textContent = fmt(remaining); modeEl.textContent = mode; }
  function stop() { clearInterval(timer); timer = null; toggle.textContent = "▶ Reprendre"; fab.classList.remove("run"); clearGuard(); }
  function tick() {
    remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    if (remaining <= 0) {
      stop();
      mode = (mode === "Travail") ? "Pause" : "Travail";
      remaining = (mode === "Travail") ? WORK : BREAK;
      var msg = mode === "Pause" ? "🍅 Session terminée ! Fais une pause de 5 min." : "⏰ Pause finie — au travail !";
      if (document.hidden) { siren(3); pushNotif("🍅 Pomodoro", msg); }
      else { try { new Audio("data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=").play(); } catch (e) {} }
      alert(msg);
    }
    paint();
  }
  fab.addEventListener("click", function () { panel.classList.toggle("open"); });
  toggle.addEventListener("click", function () {
    if (timer) { stop(); }
    else {
      endAt = Date.now() + remaining * 1000;
      timer = setInterval(tick, 1000); toggle.textContent = "⏸ Pause"; fab.classList.add("run");
      if (guardOn) unlockAlert();
    }
  });
  pomo.querySelector("#pomoReset").addEventListener("click", function () { stop(); remaining = (mode === "Travail") ? WORK : BREAK; toggle.textContent = "▶ Démarrer"; paint(); });
  pomo.querySelector("#pomoWork").addEventListener("click", function () { stop(); mode = "Travail"; remaining = WORK; toggle.textContent = "▶ Démarrer"; paint(); });
  pomo.querySelector("#pomoBreak").addEventListener("click", function () { stop(); mode = "Pause"; remaining = BREAK; toggle.textContent = "▶ Démarrer"; paint(); });
  paint(); paintNote();
})();
