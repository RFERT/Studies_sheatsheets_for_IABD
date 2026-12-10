/* =========================================================
   course.js — Moteur de rendu des cours Markdown
   Lit le manifeste window.COURS + le fichier .md du module,
   fabrique la page (sommaire, quiz, progression, MathJax).
   URL : cours.html?c=<codeMatière>[&m=<idModule>]
   ========================================================= */
(function () {
  "use strict";

  var THEME_KEY = "esgi-portal-theme";
  var LAST_KEY = "cmd-last-module";

  function qs(name) {
    return new URLSearchParams(location.search).get(name);
  }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function esc(s) { return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  /* ---------- Thème ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    var b = document.getElementById("theme-toggle");
    if (b) b.textContent = t === "light" ? "🌙 Sombre" : "☀️ Clair";
  }
  function initTheme() {
    var saved = localStorage.getItem(THEME_KEY) ||
      ((window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark");
    applyTheme(saved);
  }

  /* ---------- Progression (doneMap par matière) ---------- */
  function doneKey(code) { return "cours-" + code.toLowerCase() + "-done"; }
  function getDone(code) {
    try { return JSON.parse(localStorage.getItem(doneKey(code))) || {}; } catch (e) { return {}; }
  }
  function setDone(code, id, val) {
    var d = getDone(code);
    if (val) d[id] = true; else delete d[id];
    try { localStorage.setItem(doneKey(code), JSON.stringify(d)); } catch (e) {}
  }

  /* ---------- Journal d'activité (bilan hebdo + points faibles) ---------- */
  var ACT_KEY = "esgi-activity";
  function logActivity(entry) {
    try {
      var l = JSON.parse(localStorage.getItem(ACT_KEY)) || [];
      if (!Array.isArray(l)) l = [];
      entry.t = Date.now();
      l.push(entry);
      if (l.length > 600) l = l.slice(l.length - 600);
      localStorage.setItem(ACT_KEY, JSON.stringify(l));
    } catch (e) {}
  }

  function findSubject(code) {
    if (!window.COURS || !Array.isArray(window.COURS.subjects)) return null;
    code = (code || "").toLowerCase();
    return window.COURS.subjects.find(function (s) { return (s.code || "").toLowerCase() === code; }) || null;
  }

  function setBrand(subject) {
    var logo = document.querySelector(".course-topbar .logo");
    var name = document.querySelector(".course-topbar .txt");
    if (logo) logo.textContent = subject ? subject.emoji : "📚";
    if (name) name.textContent = subject ? subject.name : "Cours";
    if (subject && subject.color) document.documentElement.style.setProperty("--sc", subject.color);
    if (subject) { var f = document.querySelector('link[rel="icon"]'); if (f) setFavicon(subject.emoji); }
  }
  function setFavicon(emoji) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><text y="52" font-size="52">' + emoji + "</text></svg>";
    var link = document.querySelector('link[rel="icon"]');
    if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
    link.href = "data:image/svg+xml," + encodeURIComponent(svg);
  }

  /* ---------- Rendu : index d'une matière ---------- */
  function renderIndex(subject, host) {
    document.title = subject.name + " — Cours";
    var done = getDone(subject.code);
    var cards = (subject.modules || []).map(function (m, i) {
      var flag = done[m.id] ? '<span class="done-flag">✓</span>' : "";
      return '<a class="mod-card" href="cours.html?c=' + encodeURIComponent(subject.code) + "&m=" + encodeURIComponent(m.id) + '">' +
        flag +
        '<span class="num">' + (m.badge || ("Module " + (i + 1))) + "</span>" +
        "<h3>" + esc(m.title) + "</h3>" +
        (m.desc ? "<p>" + esc(m.desc) + "</p>" : "") + "</a>";
    }).join("");
    var nDone = (subject.modules || []).filter(function (m) { return done[m.id]; }).length;
    var total = (subject.modules || []).length;
    host.className = "course-wrap index";
    var aideBtn = subject.aide
      ? '<a class="btn" style="border-color:var(--sc);color:color-mix(in srgb, var(--sc) var(--sc-mix), var(--text))" href="aide.html?c=' +
        encodeURIComponent(subject.code) + '">⚡ Antisèche (fiche de révision)</a>'
      : "";
    var shareBtn = '<button class="btn" id="share-btn" type="button" title="Partager (lien + QR)">🔗 Partager</button>';
    host.innerHTML =
      '<div class="breadcrumb"><a href="index.html">Accueil</a> › ' + esc(subject.name) + "</div>" +
      "<h1>" + subject.emoji + " " + esc(subject.name) + "</h1>" +
      (subject.desc ? '<p class="lede">' + esc(subject.desc) + "</p>" : "") +
      '<div class="meta-row"><span class="chip">' + total + " module" + (total > 1 ? "s" : "") + "</span>" +
      '<span class="chip">' + nDone + " terminé" + (nDone > 1 ? "s" : "") + "</span>" +
      (subject.tags ? subject.tags.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") : "") +
      "</div>" +
      '<div class="meta-row">' + aideBtn + shareBtn + "</div>" +
      '<div class="mod-grid">' + cards + "</div>";
    setBrand(subject);
    var sb = host.querySelector("#share-btn");
    if (sb && window.ESGIShare) sb.addEventListener("click", function () { window.ESGIShare.open(location.href, subject.name + " — Cours"); });
    else if (sb) sb.style.display = "none";
  }

  /* ---------- Rendu : un module ---------- */
  function fetchText(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    });
  }

  function renderModule(subject, module, host) {
    host.innerHTML = '<div class="course-loading">⏳ Chargement du cours…</div>';
    fetchText(module.file).then(function (src) {
      var parsed = window.MD.render(src);
      var meta = parsed.meta || {};
      var title = meta.title || module.title || "Module";
      document.title = title + " — " + subject.name;

      // sommaire auto (h2 + h3)
      var toc = "";
      if (parsed.headings.length > 1) {
        toc = '<div class="toc"><h4>Sommaire</h4><ol>' +
          parsed.headings.map(function (h) {
            return '<li class="lvl' + h.level + '"><a href="#' + h.id + '">' + esc(h.text) + "</a></li>";
          }).join("") + "</ol></div>";
      }

      // domaines & objectifs
      var domains = "";
      var dm = meta.domains;
      if (dm) {
        if (!Array.isArray(dm)) dm = String(dm).split(",").map(function (x) { return x.trim(); });
        var map = { data: "data", "big data": "bigdata", bigdata: "bigdata", ia: "ia", ai: "ia" };
        domains = '<div class="domains">' + dm.filter(Boolean).map(function (d) {
          var cls = map[d.toLowerCase()] || "data";
          return '<span class="domain ' + cls + '"><span class="dot"></span>' + esc(d.toUpperCase()) + "</span>";
        }).join("") + "</div>";
      }
      var chips = "";
      var info = [];
      if (meta.niveau) info.push(meta.niveau);
      if (meta.duree) info.push("⏱️ " + meta.duree);
      var tg = meta.tags; if (tg && !Array.isArray(tg)) tg = String(tg).split(",").map(function (x) { return x.trim(); });
      (tg || []).forEach(function (t) { info.push(t); });
      if (info.length) chips = '<div class="meta-row">' + info.filter(Boolean).map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div>";
      var objectifs = meta.objectifs ? '<div class="callout goal"><span class="label">🎯 Objectifs</span>' + window.MD.inline(meta.objectifs) + "</div>" : "";

      // navigation prev/next
      var mods = subject.modules || [];
      var idx = mods.findIndex(function (m) { return m.id === module.id; });
      var prev = idx > 0 ? mods[idx - 1] : null;
      var next = idx >= 0 && idx < mods.length - 1 ? mods[idx + 1] : null;
      var link = function (m) { return "cours.html?c=" + encodeURIComponent(subject.code) + "&m=" + encodeURIComponent(m.id); };
      var prevnext = '<div class="prevnext">' +
        (prev ? '<a class="prev" href="' + link(prev) + '"><span class="pn-lbl">← Précédent</span><span class="pn-ttl">' + esc(prev.title) + "</span></a>" : "") +
        (next ? '<a class="next" href="' + link(next) + '"><span class="pn-lbl">Suivant →</span><span class="pn-ttl">' + esc(next.title) + "</span></a>" : "") +
        "</div>";

      var isDone = !!getDone(subject.code)[module.id];
      var doneBtn = '<button class="done-btn' + (isDone ? " is-done" : "") + '" id="done-btn">' +
        (isDone ? "✓ Module terminé" : "Marquer ce module comme terminé") + "</button>";

      // temps de lecture estimé
      var words = parsed.html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
      var readMin = Math.max(1, Math.round(words / 180));
      var readChip = '<div class="readtime">⏱️ ~' + readMin + " min de lecture · " +
        parsed.headings.length + " section" + (parsed.headings.length > 1 ? "s" : "") +
        '<button class="tts-btn" id="tts-btn" type="button" title="Lecture audio">🔊 Écouter</button>' +
        '<button class="tts-btn" id="share-btn" type="button" title="Partager (lien + QR)">🔗 Partager</button></div>';

      var notesBlock =
        '<details class="notes" id="notes-block"><summary>📝 Mes notes sur ce module</summary>' +
        '<textarea id="notes-area" placeholder="Écris ici tes notes perso (sauvegardées sur cet appareil)…"></textarea>' +
        '<div class="notes-foot"><span id="notes-status">Sauvegarde auto</span>' +
        '<button class="notes-copy" id="notes-copy" type="button">Copier</button></div></details>';

      host.className = "course-wrap";
      host.innerHTML =
        '<div class="breadcrumb"><a href="index.html">Accueil</a> › ' +
        '<a href="cours.html?c=' + encodeURIComponent(subject.code) + '">' + esc(subject.name) + "</a> › " + esc(title) + "</div>" +
        "<h1>" + esc(title) + "</h1>" +
        (meta.subtitle ? '<p class="lede">' + window.MD.inline(meta.subtitle) + "</p>" : "") +
        domains + chips + readChip + objectifs + toc +
        '<div class="content">' + parsed.html + "</div>" +
        notesBlock +
        '<div class="lesson-end">' + doneBtn + "</div>" + prevnext;

      setBrand(subject);
      enhanceContent(host);
      wireQuizzes(host, subject, module);
      wireDone(subject, module, host);
      wireNotes(subject, module, host);
      wireTTS(host);
      wireShare(host, title);
      wireViz(host);
      typeset(host);
      recordLast(subject, module, title);
    }).catch(function (err) {
      host.className = "course-wrap";
      host.innerHTML = '<div class="course-error"><h2>😕 Impossible de charger ce cours</h2>' +
        "<p>Fichier : <code>" + esc(module.file) + "</code><br>" + esc(String(err)) + "</p>" +
        "<p>Si tu ouvres le site par double-clic (<code>file://</code>), certains navigateurs bloquent la lecture des fichiers locaux. " +
        "Ouvre-le via <b>GitHub Pages</b>, ou lance un petit serveur local : <code>python -m http.server</code> puis va sur <code>http://localhost:8000</code>.</p>" +
        '<p><a class="btn" href="cours.html?c=' + encodeURIComponent(subject.code) + '">← Retour à la matière</a></p></div>';
    });
  }

  /* ---------- Enrichissement du contenu rendu ---------- */
  function enhanceContent(host) {
    try { enhanceCulture(host); } catch (e) {}
    try { addCopyButtons(host); } catch (e) {}
    try { highlightCode(host); } catch (e) {}
    try { wireCloze(host); } catch (e) {}
  }

  // Cartes à trous : cliquer/entrée pour révéler
  function wireCloze(host) {
    host.querySelectorAll(".cloze").forEach(function (c) {
      c.addEventListener("click", function () { c.classList.toggle("revealed"); });
      c.addEventListener("keydown", function (e) {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); c.classList.toggle("revealed"); }
      });
    });
  }

  // Culture : liste de personnes -> .names ; liste de liens seuls -> .clinks (pills)
  function enhanceCulture(host) {
    host.querySelectorAll(".culture ul").forEach(function (ul) {
      var lis = Array.prototype.slice.call(ul.children).filter(function (n) { return n.tagName === "LI"; });
      if (!lis.length) return;
      var allLinks = lis.every(function (li) {
        var a = li.querySelector("a");
        return a && li.textContent.trim() === a.textContent.trim();
      });
      if (allLinks) {
        var div = document.createElement("div");
        div.className = "clinks";
        lis.forEach(function (li) { div.appendChild(li.querySelector("a")); });
        ul.parentNode.replaceChild(div, ul);
        return;
      }
      var hasNames = lis.some(function (li) { return li.querySelector("strong, b"); });
      if (hasNames) ul.classList.add("names");
    });
  }

  // Bouton « Copier » sur chaque bloc de code
  function addCopyButtons(host) {
    host.querySelectorAll("pre.code").forEach(function (pre) {
      var btn = document.createElement("button");
      btn.className = "copy-btn"; btn.type = "button"; btn.textContent = "Copier";
      btn.addEventListener("click", function () {
        var code = pre.querySelector("code");
        var txt = code ? code.textContent : pre.textContent;
        var done = function () { btn.textContent = "Copié ✓"; btn.classList.add("ok");
          setTimeout(function () { btn.textContent = "Copier"; btn.classList.remove("ok"); }, 1400); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, function () {});
        } else {
          var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta);
          ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} ta.remove();
        }
      });
      pre.appendChild(btn);
    });
  }

  // Coloration syntaxique légère et robuste (une seule passe, ne touche que le texte du <code>)
  var KEYWORDS = {
    rust: "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while",
    python: "and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield True False None",
    bash: "if then else elif fi for while do done case esac function in return export local echo cd",
    sql: "select from where group by order having join left right inner outer on as insert update delete into values create table drop alter index distinct limit union and or not null",
    js: "var let const function return if else for while do switch case break continue new this typeof instanceof class extends super import export default await async yield true false null undefined",
    c: "auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL size_t FILE EOF",
    haskell: "module import qualified as hiding where let in do if then else case of data type newtype class instance deriving return otherwise",
    ocaml: "let rec in and fun function match with when type of if then else begin end module open struct sig val mutable not true false"
  };
  function escHtml(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function highlightCode(host) {
    host.querySelectorAll("pre.code[data-lang]").forEach(function (pre) {
      var lang = (pre.getAttribute("data-lang") || "").toLowerCase();
      var map = { js: "js", javascript: "js", ts: "js", typescript: "js", py: "python", python: "python",
        rust: "rust", rs: "rust", bash: "bash", sh: "bash", shell: "bash", console: "bash", toml: null, sql: "sql",
        c: "c", h: "c", json: "js", jsonc: "js", powershell: "bash", ps1: "bash", pwsh: "bash",
        haskell: "haskell", hs: "haskell", ocaml: "ocaml", ml: "ocaml" };
      if (!(lang in map)) return;
      var key = map[lang];
      if (!key) return;
      var code = pre.querySelector("code");
      if (!code || code.querySelector("span")) return;
      var comment = (key === "python" || key === "bash") ? "#[^\\n]*"
        : (key === "sql" || key === "haskell") ? "--[^\\n]*"
        : key === "ocaml" ? "\\(\\*[\\s\\S]*?\\*\\)"
        : "\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/";
      var kw = KEYWORDS[key].split(" ").join("|");
      // En Haskell / OCaml, l'apostrophe sert aussi dans les noms (x', 'a) : seul un caractère isolé est un littéral
      var charLit = (key === "haskell" || key === "ocaml") ? "'(?:[^'\\\\\\n]|\\\\.)'" : "'(?:[^'\\\\]|\\\\.)*'";
      var parts = [
        '"(?:[^"\\\\]|\\\\.)*"', charLit,                    // 1 chaînes
        comment,                                              // 2 commentaires
        (key === "c" ? "#\\s*[a-z]+\\b|" : "") + "\\b(?:" + kw + ")\\b", // 3 mots-clés (+ directives C)
        "\\b\\d[\\d_.]*\\b",                                 // 4 nombres
        "[A-Za-z_][A-Za-z0-9_]*(?=\\s*\\()"                 // 5 appels de fonction
      ];
      var re = new RegExp("(" + parts[0] + "|" + parts[1] + ")|(" + parts[2] + ")|(" + parts[3] + ")|(" + parts[4] + ")|(" + parts[5] + ")", "g");
      var src = escHtml(code.textContent);
      code.innerHTML = src.replace(re, function (m, str, com, k, num, fn) {
        if (str !== undefined) return '<span class="tok-str">' + m + "</span>";
        if (com !== undefined) return '<span class="tok-com">' + m + "</span>";
        if (k !== undefined) return '<span class="tok-kw">' + m + "</span>";
        if (num !== undefined) return '<span class="tok-num">' + m + "</span>";
        if (fn !== undefined) return '<span class="tok-fn">' + m + "</span>";
        return m;
      });
    });
  }

  /* ---------- Quiz ---------- */
  function wireQuizzes(host, subject, module) {
    host.querySelectorAll(".quiz").forEach(function (quiz) {
      var answer = parseInt(quiz.getAttribute("data-answer"), 10);
      var opts = Array.prototype.slice.call(quiz.querySelectorAll(".opt"));
      opts.forEach(function (opt, i) {
        opt.addEventListener("click", function () {
          if (quiz.classList.contains("answered")) return;
          quiz.classList.add("answered");
          opts.forEach(function (o, j) {
            if (j === answer) o.classList.add("correct");
            else if (j === i) o.classList.add("wrong");
          });
          if (subject) logActivity({ k: "quiz", c: subject.code, m: module ? module.id : "", ok: i === answer });
          var fb = quiz.querySelector(".feedback");
          if (fb) {
            var ex = fb.getAttribute("data-explain");
            fb.innerHTML = (i === answer ? "✅ Correct ! " : "❌ Pas tout à fait. ") + (ex || "");
            if (window.MathJax && window.MathJax.typesetPromise) window.MathJax.typesetPromise([fb]);
          }
        });
      });
    });
  }

  /* ---------- Bouton « terminé » ---------- */
  function wireDone(subject, module, host) {
    var btn = host.querySelector("#done-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var now = !btn.classList.contains("is-done");
      setDone(subject.code, module.id, now);
      btn.classList.toggle("is-done", now);
      btn.textContent = now ? "✓ Module terminé" : "Marquer ce module comme terminé";
      if (now) logActivity({ k: "module", c: subject.code, m: module.id, title: module.title });
    });
  }

  /* ---------- Notes personnelles par module ---------- */
  function notesKey(subject, module) { return "cours-notes-" + subject.code.toLowerCase() + "-" + module.id; }
  function wireNotes(subject, module, host) {
    var ta = host.querySelector("#notes-area");
    if (!ta) return;
    var key = notesKey(subject, module);
    var status = host.querySelector("#notes-status");
    var box = host.querySelector("#notes-block");
    try { ta.value = localStorage.getItem(key) || ""; } catch (e) {}
    if (ta.value && box) box.open = true;
    var t = null;
    ta.addEventListener("input", function () {
      if (status) status.textContent = "…";
      clearTimeout(t);
      t = setTimeout(function () {
        try { localStorage.setItem(key, ta.value); } catch (e) {}
        if (status) { status.textContent = "Enregistré ✓"; setTimeout(function () { status.textContent = "Sauvegarde auto"; }, 1200); }
      }, 400);
    });
    var cp = host.querySelector("#notes-copy");
    if (cp) cp.addEventListener("click", function () {
      var done = function () { cp.textContent = "Copié ✓"; setTimeout(function () { cp.textContent = "Copier"; }, 1200); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, function () {});
      else { ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} }
    });
  }

  /* ---------- Lecture audio (synthèse vocale) ---------- */
  function wireTTS(host) {
    var btn = host.querySelector("#tts-btn");
    if (!btn) return;
    if (!("speechSynthesis" in window)) { btn.style.display = "none"; return; }
    var speaking = false;
    function stop() { window.speechSynthesis.cancel(); speaking = false; btn.classList.remove("on"); btn.textContent = "🔊 Écouter"; }
    btn.addEventListener("click", function () {
      if (speaking) { stop(); return; }
      var content = host.querySelector(".content");
      var text = content ? content.textContent.replace(/\s+/g, " ").trim() : "";
      if (!text) return;
      var u = new SpeechSynthesisUtterance(text.slice(0, 32000));
      u.lang = "fr-FR"; u.rate = 1.0;
      u.onend = stop; u.onerror = stop;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      speaking = true; btn.classList.add("on"); btn.textContent = "⏹ Arrêter";
    });
    window.addEventListener("beforeunload", function () { try { window.speechSynthesis.cancel(); } catch (e) {} });
  }

  /* ---------- Partage (lien + QR) ---------- */
  function wireShare(host, title) {
    var btn = host.querySelector("#share-btn");
    if (!btn) return;
    if (!window.ESGIShare) { btn.style.display = "none"; return; }
    btn.addEventListener("click", function () { window.ESGIShare.open(location.href, title); });
  }

  function recordLast(subject, module, title) {
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({
        url: "cours.html?c=" + encodeURIComponent(subject.code) + "&m=" + encodeURIComponent(module.id),
        title: subject.emoji + " " + title
      }));
    } catch (e) {}
  }

  /* ---------- Visualisations interactives (::: viz), chargées à la demande ---------- */
  function wireViz(host) {
    if (!host.querySelector(".viz[data-viz]")) return;
    if (window.Viz) { window.Viz.mount(host); return; }
    var s = document.createElement("script");
    s.src = "assets/viz.js";
    s.onload = function () { if (window.Viz) window.Viz.mount(host); };
    document.head.appendChild(s);
  }

  /* ---------- MathJax (chargé à la demande) ---------- */
  function typeset(host) {
    var hasMath = /\\\(|\\\[|math-block/.test(host.innerHTML);
    if (!hasMath) return;
    if (window.MathJax && window.MathJax.typesetPromise) { window.MathJax.typesetPromise([host]); return; }
    if (document.getElementById("mathjax-cdn")) return;
    window.MathJax = { tex: { inlineMath: [["\\(", "\\)"]], displayMath: [["\\[", "\\]"]] }, svg: { fontCache: "global" } };
    var s = document.createElement("script");
    s.id = "mathjax-cdn"; s.async = true;
    s.src = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js";
    document.head.appendChild(s);
  }

  /* ---------- Barre de lecture + retour haut ---------- */
  function initChrome() {
    var bar = document.querySelector(".read-progress > span");
    var top = document.querySelector(".to-top");
    window.addEventListener("scroll", function () {
      var h = document.documentElement;
      var sc = h.scrollTop, max = h.scrollHeight - h.clientHeight;
      if (bar) bar.style.width = (max > 0 ? (sc / max * 100) : 0) + "%";
      if (top) top.classList.toggle("show", sc > 400);
    }, { passive: true });
    if (top) top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    var tgl = document.getElementById("theme-toggle");
    if (tgl) tgl.addEventListener("click", function () {
      applyTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
  }

  /* ---------- Boot ---------- */
  function boot() {
    initTheme();
    initChrome();
    var host = document.getElementById("course-root");
    if (!host) return;
    var code = qs("c"), mid = qs("m");
    var subject = findSubject(code);
    if (!subject) {
      host.className = "course-wrap";
      host.innerHTML = '<div class="course-error"><h2>Matière introuvable</h2>' +
        "<p>Le paramètre <code>?c=" + esc(code || "") + "</code> ne correspond à aucune matière du manifeste.</p>" +
        '<p><a class="btn" href="index.html">← Retour à l\'accueil</a></p></div>';
      return;
    }
    // Un cours codé sur-mesure a la priorité : on redirige sans construire le Markdown.
    if (subject.page) { location.replace(subject.page); return; }
    if (!mid) { renderIndex(subject, host); return; }
    var module = (subject.modules || []).find(function (m) { return m.id === mid; });
    if (!module) {
      host.className = "course-wrap";
      host.innerHTML = '<div class="course-error"><h2>Module introuvable</h2>' +
        '<p><a class="btn" href="cours.html?c=' + encodeURIComponent(subject.code) + '">← Retour à la matière</a></p></div>';
      return;
    }
    renderModule(subject, module, host);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
