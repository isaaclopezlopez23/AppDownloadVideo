/* EPYA 2026 · App de estudio offline (ArcGIS API for Python Associate) */
"use strict";

// ---------- Datos y constantes ----------
const QB = (window.QBANK || []).slice();
const QMAP = Object.fromEntries(QB.map(q => [q.id, q]));
const STUDY = window.STUDY || [];
const CARDS = window.CARDS || [];
const DOM = {
  admin:    {name: "Administration",     short: "Administración", ab: "Adm", w: 31, color: "var(--d-admin)"},
  content:  {name: "Content Management", short: "Contenido",      ab: "Cont", w: 32, color: "var(--d-content)"},
  vis:      {name: "Visualization",      short: "Visualización",  ab: "Vis", w: 20, color: "var(--d-vis)"},
  analysis: {name: "Analyze",            short: "Análisis",       ab: "Anál", w: 17, color: "var(--d-analysis)"},
  exam:     {name: "Examen",             short: "Examen",         w: 0,  color: "var(--d-exam)"},
};
const DOMAINS = ["admin", "content", "vis", "analysis"];
const KEY = "epya2026_state_v1";
const LET = ["A", "B", "C", "D", "E"];

// ---------- Persistencia (bridge Android + localStorage) ----------
const Store = {
  get(k) {
    try { if (window.AndroidStore) { const v = window.AndroidStore.get(k); if (v) return v; } } catch (e) {}
    try { return localStorage.getItem(k); } catch (e) { return null; }
  },
  set(k, v) {
    try { if (window.AndroidStore) window.AndroidStore.set(k, v); } catch (e) {}
    try { localStorage.setItem(k, v); } catch (e) {}
  },
};
function defaultState() {
  return {v: 1, ans: {}, marked: {}, exams: [], exam: null, cards: {},
          settings: {theme: "dark", font: 1, shuffle: true}, lastStudy: null, created: Date.now()};
}
let S = defaultState();
try { const raw = Store.get(KEY); if (raw) S = Object.assign(defaultState(), JSON.parse(raw)); } catch (e) { console.warn(e); }
let saveTimer = null;
function save(now) {
  clearTimeout(saveTimer);
  const doSave = () => Store.set(KEY, JSON.stringify(S));
  if (now) doSave(); else saveTimer = setTimeout(doSave, 250);
}

// ---------- Utilidades ----------
const $ = (sel, el = document) => el.querySelector(sel);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const escCode = s => String(s).replace(/[&<>]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;"}[c]));
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const fmtDate = t => new Date(t).toLocaleString("es-ES", {day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit"});
function fmtTime(ms) { ms = Math.max(0, ms); const s = Math.floor(ms / 1000); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(ss).padStart(2, "0"); }
function qMono(q) { return q.o.filter(looksCode).length >= 2; }
function looksCode(s) { return /[=()[\]{}]/.test(s) && !/^[A-Z][a-z]+[ ,:]/.test(s) || /^[\w]+(\.[\w]+)+$/.test(s); }
function hl(code) {
  return escCode(code).replace(/(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(import|from|as|for|in|if|else|elif|def|return|True|False|None|and|or|not|lambda|with|print)\b/g,
    (m, c, s, k) => c ? '<span class="c">' + c + "</span>" : s ? '<span class="s">' + s + "</span>" : '<span class="k">' + k + "</span>");
}
function inline(t) {
  return t.split(/(`[^`]+`)/g).map(seg => {
    if (seg.startsWith("`") && seg.endsWith("`") && seg.length > 1) return "<code>" + esc(seg.slice(1, -1)) + "</code>";
    return esc(seg).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  }).join("");
}
function md(src) {
  const L = src.replace(/\r/g, "").split("\n"); const out = []; let i = 0;
  const isBlock = l => /^(```|\|.*\|\s*$|#{1,4} |\s*[-*] |\d+\. )/.test(l);
  while (i < L.length) {
    const l = L[i];
    if (l.startsWith("```")) { const buf = []; i++; while (i < L.length && !L[i].startsWith("```")) buf.push(L[i++]); i++;
      out.push('<pre class="code"><code>' + hl(buf.join("\n")) + "</code></pre>"); continue; }
    if (/^\|.*\|\s*$/.test(l)) { const rows = []; while (i < L.length && /^\|.*\|\s*$/.test(L[i])) rows.push(L[i++]);
      const cells = r => r.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      let h = "<table><thead><tr>" + cells(rows[0]).map(c => "<th>" + inline(c) + "</th>").join("") + "</tr></thead><tbody>";
      rows.slice(2).forEach(r => { h += "<tr>" + cells(r).map(c => "<td>" + inline(c) + "</td>").join("") + "</tr>"; });
      out.push(h + "</tbody></table>"); continue; }
    const hm = l.match(/^(#{2,4}) (.*)$/);
    if (hm) { const n = hm[1].length + 1; out.push("<h" + n + ">" + inline(hm[2]) + "</h" + n + ">"); i++; continue; }
    if (/^\s*[-*] /.test(l)) { const items = []; while (i < L.length && /^\s*[-*] /.test(L[i])) { items.push(L[i++].replace(/^\s*[-*] /, ""));
        while (i < L.length && /^\s{2,}\S/.test(L[i]) && !/^\s*[-*] /.test(L[i])) items[items.length - 1] += " " + L[i++].trim(); }
      out.push("<ul>" + items.map(x => "<li>" + inline(x) + "</li>").join("") + "</ul>"); continue; }
    if (/^\d+\. /.test(l)) { const items = []; while (i < L.length && /^\d+\. /.test(L[i])) items.push(L[i++].replace(/^\d+\. /, ""));
      out.push("<ol>" + items.map(x => "<li>" + inline(x) + "</li>").join("") + "</ol>"); continue; }
    if (!l.trim() || /^# /.test(l)) { i++; continue; }
    const buf = [l]; i++; while (i < L.length && L[i].trim() && !isBlock(L[i])) buf.push(L[i++]);
    out.push("<p>" + inline(buf.join(" ")) + "</p>");
  }
  return out.join("\n");
}
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function modal(html, onReady) {
  const bg = document.createElement("div"); bg.className = "modal-bg"; bg.innerHTML = '<div class="modal">' + html + "</div>";
  document.body.appendChild(bg); const close = () => bg.remove();
  bg.addEventListener("click", e => { if (e.target === bg) close(); });
  if (onReady) onReady(bg, close); return close;
}
function confirmBox(title, text, okLabel, onOk, danger) {
  modal("<h3>" + esc(title) + "</h3><p class='muted'>" + esc(text) + "</p><div class='row' style='justify-content:flex-end;margin-top:16px'>" +
    "<button class='btn ghost' data-x>Cancelar</button><button class='btn " + (danger ? "danger" : "primary") + "' data-ok>" + esc(okLabel) + "</button></div>",
    (bg, close) => { $("[data-x]", bg).onclick = close; $("[data-ok]", bg).onclick = () => { close(); onOk(); }; });
}

// ---------- Estadísticas ----------
function record(qid, ok) {
  const a = S.ans[qid] || {n: 0, ok: 0, last: null, streak: 0, t: 0};
  a.n++; if (ok) { a.ok++; a.streak = (a.streak || 0) + 1; } else a.streak = 0;
  a.last = ok; a.t = Date.now(); S.ans[qid] = a;
}
function domStats(d) {
  const qs = QB.filter(q => !d || q.d === d); let seen = 0, right = 0;
  qs.forEach(q => { const a = S.ans[q.id]; if (a) { seen++; if (a.last) right++; } });
  return {total: qs.length, seen, right, acc: pct(right, seen), cov: pct(seen, qs.length)};
}
const wrongIds = () => QB.filter(q => S.ans[q.id] && S.ans[q.id].last === false).map(q => q.id);
const markedIds = () => QB.filter(q => S.marked[q.id]).map(q => q.id);
function readiness() {
  // Precisión ponderada por el peso oficial; penaliza poca cobertura
  let acc = 0, cov = 0;
  DOMAINS.forEach(d => { const s = domStats(d); acc += s.acc * DOM[d].w / 100; cov += s.cov * DOM[d].w / 100; });
  return {acc: Math.round(acc), cov: Math.round(cov)};
}

// ---------- Navegación ----------
let view = {name: "home"}; const hist = [];
let ticker = null;
function go(name, params, replace) {
  if (!replace) hist.push(view);
  view = Object.assign({name}, params || {}); render(); window.scrollTo(0, 0);
}
function back() {
  if (document.querySelector(".modal-bg")) { document.querySelectorAll(".modal-bg").forEach(m => m.remove()); return true; }
  if (view.name === "exam" && S.exam && !S.exam.done) {
    confirmBox("Salir del simulacro", "El simulacro queda guardado y el tiempo sigue corriendo. Puedes retomarlo desde Simulacro.", "Salir", () => { hist.length = 0; view = {name: "examSetup"}; render(); });
    return true;
  }
  if (hist.length) { view = hist.pop(); render(); return true; }
  if (view.name !== "home") { view = {name: "home"}; render(); return true; }
  return false;
}
window.appBack = back;
function tab(name) { hist.length = 0; view = {name}; render(); window.scrollTo(0, 0); }

const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  study: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16M8 7h7M8 11h7"/>',
  practice: '<path d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
  exam: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  cards: '<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 2h12a2 2 0 0 1 2 2v12"/>',
  stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
};
const TABS = [["home", "Inicio"], ["study", "Temario"], ["practiceSetup", "Practicar", "practice"], ["examSetup", "Simulacro", "exam"], ["cards", "Tarjetas"], ["stats", "Progreso"]];
function tabOf(n) {
  if (["study", "studyDomain", "studySection"].includes(n)) return "study";
  if (["practiceSetup", "practice", "summary"].includes(n)) return "practiceSetup";
  if (["examSetup", "exam", "examResult", "examReview"].includes(n)) return "examSetup";
  return n;
}

// ---------- Render principal ----------
function render() {
  clearInterval(ticker); ticker = null;
  const light = S.settings.theme === "light";
  document.documentElement.classList.toggle("light", light);
  if (render.light !== light) { render.light = light; try { if (window.AndroidStore && window.AndroidStore.setLight) window.AndroidStore.setLight(light); } catch (e) {} }
  document.documentElement.style.setProperty("--fs", S.settings.font || 1);
  const V = VIEWS[view.name] || VIEWS.home;
  const r = V();
  const showBack = view.name !== "home" && !["study", "practiceSetup", "examSetup", "cards", "stats"].includes(view.name) || hist.length;
  const nav = TABS.map(([n, label, ic]) => '<button class="' + (tabOf(view.name) === n ? "on" : "") + '" data-tab="' + n + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[ic || n] + "</svg>" + label + "</button>").join("");
  document.body.innerHTML =
    '<header class="top">' + (showBack ? '<button class="back" data-back aria-label="Atrás">‹</button>' : "") +
    "<h1>" + esc(r.title || "EPYA 2026") + '</h1><div class="right">' + (r.right || "") + "</div></header>" +
    "<main>" + r.html + "</main>" + (r.hideNav ? "" : '<nav class="bottom">' + nav + "</nav>");
  const bk = $("[data-back]"); if (bk) bk.onclick = () => back();
  document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => {
    if (view.name === "exam" && S.exam && !S.exam.done) { back(); return; }
    tab(b.dataset.tab);
  });
  if (r.after) r.after();
}

// ---------- Vistas ----------
const VIEWS = {};

VIEWS.home = () => {
  const r = readiness(); const all = domStats(); const w = wrongIds().length, m = markedIds().length;
  const lastEx = S.exams[S.exams.length - 1];
  let html = '<div class="card hero"><div class="spread"><div><div class="small muted">ArcGIS API for Python Associate 2026</div>' +
    '<h2 style="margin:.15em 0">Preparación EPYA_2026</h2><div class="muted small">75 preguntas · 90 min · inglés · API 2.4.2</div></div>' +
    '<div style="text-align:right"><div class="kpi">' + (all.seen ? r.acc + "%" : "—") + '</div><div class="small muted">aciertos ponderados</div></div></div>' +
    '<div class="sep" style="background:rgba(255,255,255,.15)"></div><div class="row small"><span>Vistas ' + all.seen + "/" + all.total +
    " preguntas (" + all.cov + "%)</span>" + (lastEx ? "<span>· Último simulacro: <b>" + lastEx.score + "%</b></span>" : "") + "</div></div>";
  if (S.exam && !S.exam.done) {
    const left = S.exam.end - Date.now();
    html += '<div class="card click" style="margin-top:14px;border-color:var(--warn)" data-resume><div class="spread"><div><b>Simulacro en curso</b><div class="small muted">' +
      Object.keys(S.exam.answers).length + "/" + S.exam.ids.length + " respondidas · " + (left > 0 ? "quedan " + fmtTime(left) : "tiempo agotado") +
      '</div></div><button class="btn primary">Continuar</button></div></div>';
  }
  html += '<h3>Acciones rápidas</h3><div class="grid g4">' +
    qa("quick", "⚡ 10 preguntas", "Mezcla de los cuatro dominios") +
    qa("wrong", "🔁 Repasar fallos (" + w + ")", w ? "Hasta acertarlas" : "No tienes fallos pendientes") +
    qa("marked", "⭐ Marcadas (" + m + ")", m ? "Preguntas guardadas" : "Marca preguntas con la estrella") +
    qa("exam", "⏱️ Simulacro completo", "75 preguntas en 90 minutos") + "</div>";
  html += '<h3>Dominios del examen</h3><div class="grid g2">' + DOMAINS.map(d => {
    const s = domStats(d);
    return '<div class="card click" data-dom="' + d + '"><div class="spread" style="align-items:flex-start"><div class="row" style="flex-wrap:nowrap"><span class="dot" style="background:' + DOM[d].color + '"></span><b>' + DOM[d].name +
      '</b></div><span class="badge">' + DOM[d].w + " %</span></div>" +
      '<div class="spread small muted" style="margin:10px 0 6px"><span>Vistas ' + s.seen + "/" + s.total + "</span><span>Aciertos " + (s.seen ? s.acc + "%" : "—") + "</span></div>" +
      '<div class="bar"><i style="width:' + s.acc * s.cov / 100 + "%;background:" + DOM[d].color + '"></i></div>' +
      '<div class="row" style="margin-top:12px"><button class="btn" data-studyd="' + d + '">Temario</button><button class="btn primary" data-pracd="' + d + '">Practicar</button></div></div>';
  }).join("") + "</div>";
  return {title: "EPYA 2026 · Inicio", html, after() {
    const rs = $("[data-resume]"); if (rs) rs.onclick = () => go("exam");
    document.querySelectorAll("[data-qa]").forEach(b => b.onclick = () => {
      const k = b.dataset.qa;
      if (k === "quick") startPractice({ids: shuffle(QB.map(q => q.id)).slice(0, 10), title: "10 preguntas rápidas"});
      if (k === "wrong") { const ids = wrongIds(); ids.length ? startPractice({ids: shuffle(ids), title: "Repaso de fallos", review: true}) : toast("No tienes fallos pendientes 🎉"); }
      if (k === "marked") { const ids = markedIds(); ids.length ? startPractice({ids: shuffle(ids), title: "Preguntas marcadas"}) : toast("Aún no has marcado preguntas"); }
      if (k === "exam") tab("examSetup");
    });
    document.querySelectorAll("[data-studyd]").forEach(b => b.onclick = e => { e.stopPropagation(); go("studyDomain", {d: b.dataset.studyd}); });
    document.querySelectorAll("[data-pracd]").forEach(b => b.onclick = e => { e.stopPropagation(); go("practiceSetup", {preset: b.dataset.pracd}); });
    document.querySelectorAll("[data-dom]").forEach(c => c.onclick = () => go("practiceSetup", {preset: c.dataset.dom}));
  }};
};
function qa(k, t, s) { return '<div class="card click" data-qa="' + k + '"><b>' + t + '</b><div class="small muted">' + s + "</div></div>"; }

// --- Temario
VIEWS.study = () => {
  const groups = [["exam", "Examen y novedades"], ...DOMAINS.map(d => [d, DOM[d].name + " · " + DOM[d].w + " %"])];
  let html = '<p class="muted">Lee cada tema y practica justo después. Los nombres de clases y métodos se dejan en inglés, como en el examen.</p>';
  html += '<div class="grid g2">' + groups.map(([d, label]) => {
    const docs = STUDY.filter(x => x.d === d); if (!docs.length) return "";
    return '<div class="card"><div class="row" style="margin-bottom:8px"><span class="dot" style="background:' + DOM[d].color + '"></span><b>' + esc(label) + "</b></div>" +
      docs.map(doc => '<div class="toc">' + doc.sections.map((s, i) => '<a href="#" data-doc="' + doc.id + '" data-sec="' + i + '">' + esc(s.title) + "</a>").join("") + "</div>").join("") + "</div>";
  }).join("") + "</div>";
  return {title: "Temario", html, after() {
    document.querySelectorAll("[data-doc]").forEach(a => a.onclick = e => { e.preventDefault(); go("studySection", {doc: a.dataset.doc, sec: +a.dataset.sec}); });
  }};
};
VIEWS.studyDomain = () => {
  const docs = STUDY.filter(x => x.d === view.d);
  const html = docs.map(doc => '<div class="card"><h2>' + esc(doc.title) + '</h2><div class="toc">' +
    doc.sections.map((s, i) => '<a href="#" data-doc="' + doc.id + '" data-sec="' + i + '">' + (i + 1) + ". " + esc(s.title) + "</a>").join("") + "</div></div>").join("");
  return {title: "Temario · " + DOM[view.d].short, html, after() {
    document.querySelectorAll("[data-doc]").forEach(a => a.onclick = e => { e.preventDefault(); go("studySection", {doc: a.dataset.doc, sec: +a.dataset.sec}); });
  }};
};
VIEWS.studySection = () => {
  const doc = STUDY.find(x => x.id === view.doc); const sec = doc.sections[view.sec];
  S.lastStudy = {doc: doc.id, sec: view.sec}; save();
  const prev = view.sec > 0, next = view.sec < doc.sections.length - 1;
  let html = '<div class="card md"><div class="small muted">' + esc(doc.title) + " · " + (view.sec + 1) + "/" + doc.sections.length + "</div><h2>" + esc(sec.title) + "</h2>" + md(sec.md) + "</div>";
  html += '<div class="navq"><button class="btn" data-prev ' + (prev ? "" : "disabled") + '>‹ Anterior</button>' +
    (DOMAINS.includes(doc.d) ? '<button class="btn primary" data-prac>Practicar ' + esc(DOM[doc.d].short) + "</button>" : "") +
    '<button class="btn" data-next ' + (next ? "" : "disabled") + ">Siguiente ›</button></div>";
  return {title: doc.title, html, after() {
    $("[data-prev]").onclick = () => { if (prev) { view.sec--; render(); scrollTo(0, 0); } };
    $("[data-next]").onclick = () => { if (next) { view.sec++; render(); scrollTo(0, 0); } };
    const p = $("[data-prac]"); if (p) p.onclick = () => go("practiceSetup", {preset: doc.d});
  }};
};

// --- Práctica
let PS = null; // sesión de práctica en memoria
VIEWS.practiceSetup = () => {
  if (!view.sel) view.sel = view.preset ? [view.preset] : DOMAINS.slice();
  if (!view.topics) view.topics = [];
  if (!view.count) view.count = 20;
  if (!view.order) view.order = "unseen";
  const topics = [...new Set(QB.filter(q => view.sel.includes(q.d)).map(q => q.t))].sort();
  const pool = poolFor(view);
  let html = '<div class="card"><h3 style="margin-top:0">Dominios</h3>' + DOMAINS.map(d => {
      const s = domStats(d);
      return '<span class="chip ' + (view.sel.includes(d) ? "on" : "") + '" data-d="' + d + '"><span class="dot" style="background:' + DOM[d].color + '"></span>' + DOM[d].short + " <span class='tiny'>(" + s.total + ")</span></span>";
    }).join("") +
    '<h3>Temas <span class="small muted">(opcional)</span></h3>' + topics.map(t => '<span class="chip ' + (view.topics.includes(t) ? "on" : "") + '" data-t="' + esc(t) + '">' + esc(t) + "</span>").join("") +
    '<h3>Número de preguntas</h3>' + [10, 20, 40, 0].map(n => '<span class="chip ' + (view.count === n ? "on" : "") + '" data-n="' + n + '">' + (n || "Todas") + "</span>").join("") +
    '<h3>Selección</h3>' + [["unseen", "Primero no vistas"], ["random", "Aleatoria"], ["wrong", "Solo falladas"], ["weak", "Peor rendimiento"]].map(([k, l]) => '<span class="chip ' + (view.order === k ? "on" : "") + '" data-o="' + k + '">' + l + "</span>").join("") +
    '<div class="sep"></div><div class="spread"><span class="muted">' + pool.length + ' preguntas disponibles</span><button class="btn primary" data-go ' + (pool.length ? "" : "disabled") + ">Empezar</button></div></div>";
  return {title: "Practicar", html, after() {
    document.querySelectorAll("[data-d]").forEach(c => c.onclick = () => { const d = c.dataset.d; view.sel = view.sel.includes(d) ? view.sel.filter(x => x !== d) : [...view.sel, d]; view.topics = []; render(); });
    document.querySelectorAll("[data-t]").forEach(c => c.onclick = () => { const t = c.dataset.t; view.topics = view.topics.includes(t) ? view.topics.filter(x => x !== t) : [...view.topics, t]; render(); });
    document.querySelectorAll("[data-n]").forEach(c => c.onclick = () => { view.count = +c.dataset.n; render(); });
    document.querySelectorAll("[data-o]").forEach(c => c.onclick = () => { view.order = c.dataset.o; render(); });
    $("[data-go]").onclick = () => {
      let ids = poolFor(view); if (view.count) ids = ids.slice(0, view.count);
      startPractice({ids, title: view.sel.length === 1 ? "Práctica · " + DOM[view.sel[0]].short : "Práctica"});
    };
  }};
};
function poolFor(v) {
  let qs = QB.filter(q => v.sel.includes(q.d) && (!v.topics.length || v.topics.includes(q.t)));
  if (v.order === "wrong") qs = qs.filter(q => S.ans[q.id] && S.ans[q.id].last === false);
  let ids = shuffle(qs.map(q => q.id));
  if (v.order === "unseen") ids.sort((a, b) => (S.ans[a] ? 1 : 0) - (S.ans[b] ? 1 : 0));
  if (v.order === "weak") { const sc = id => { const a = S.ans[id]; return a ? a.ok / a.n - (a.last ? 0 : 1) : 0.5; }; ids.sort((a, b) => sc(a) - sc(b)); }
  return ids;
}
function makeOrder(ids) { const o = {}; ids.forEach(id => { o[id] = S.settings.shuffle ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3]; }); return o; }
function startPractice(opts) {
  PS = {ids: opts.ids, title: opts.title, i: 0, answers: {}, order: makeOrder(opts.ids), review: !!opts.review};
  go("practice");
}
function questionHTML(q, order, chosen, reveal, flagged) {
  const corr = q.a;
  let h = '<div class="qmeta"><span class="dot" style="background:' + DOM[q.d].color + '"></span><span class="badge">' + DOM[q.d].short + '</span><span class="badge">' + esc(q.t) + '</span><span class="tiny muted">' + q.id + "</span></div>";
  h += '<div class="qtext">' + esc(q.q) + "</div>";
  if (q.c) h += '<pre class="code"><code>' + hl(q.c) + "</code></pre>";
  const mono = qMono(q);
  h += '<div class="opts">' + order.map((oi, pos) => {
    let cls = "opt";
    if (reveal) { if (oi === corr) cls += " right"; else if (oi === chosen) cls += " wrong"; }
    else if (oi === chosen) cls += " sel";
    const txt = q.o[oi];
    return '<button class="' + cls + '" data-opt="' + oi + '" ' + (reveal ? "disabled" : "") + '><span class="let">' + LET[pos] + '</span><span class="ot ' + (mono ? "mono" : "") + '">' + esc(txt) + "</span></button>";
  }).join("") + "</div>";
  return h;
}
function explainHTML(q, chosen) {
  const ok = chosen === q.a;
  return '<div class="card explain ' + (ok ? "ok" : "ko") + '"><div class="verdict ' + (ok ? "ok" : "ko") + '">' + (ok ? "✔ Correcto" : "✘ Incorrecto") + "</div>" +
    (ok ? "" : '<div class="small" style="margin-bottom:8px">Respuesta correcta: <span class="' + (qMono(q) ? "mono" : "") + '"><b>' + esc(q.o[q.a]) + "</b></span></div>") +
    '<div>' + inline(q.e) + "</div></div>";
}
VIEWS.practice = () => {
  if (!PS) return VIEWS.practiceSetup();
  const id = PS.ids[PS.i], q = QMAP[id], chosen = PS.answers[id];
  const reveal = chosen !== undefined; const done = Object.keys(PS.answers).length;
  const right = PS.ids.filter(x => PS.answers[x] === QMAP[x].a).length;
  let html = '<div class="spread small muted"><span>Pregunta ' + (PS.i + 1) + " de " + PS.ids.length + "</span><span>✔ " + right + " · ✘ " + (done - right) + "</span></div>" +
    '<div class="progress-line"><i style="width:' + pct(PS.i + 1, PS.ids.length) + '%"></i></div>';
  html += '<div class="qwrap ' + (reveal ? "split" : "") + '"><div class="card">' + questionHTML(q, PS.order[id], chosen, reveal) +
    '<div class="navq"><button class="star ' + (S.marked[id] ? "on" : "") + '" data-star>' + (S.marked[id] ? "★ Marcada" : "☆ Marcar") + "</button>" +
    (reveal ? '<button class="btn primary" data-next>' + (PS.i < PS.ids.length - 1 ? "Siguiente ›" : "Ver resumen") + "</button>" : '<button class="btn ghost" data-skip>Saltar ›</button>') +
    "</div></div>" + (reveal ? explainHTML(q, chosen) : "") + "</div>";
  return {title: PS.title, html, after() {
    document.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => {
      const oi = +b.dataset.opt; PS.answers[id] = oi; record(id, oi === q.a); save(); render();
      if (window.innerWidth < 960) setTimeout(() => { const ex = $(".explain"); if (ex) ex.scrollIntoView({behavior: "smooth", block: "nearest"}); }, 50);
    });
    $("[data-star]").onclick = () => { S.marked[id] ? delete S.marked[id] : S.marked[id] = 1; save(); render(); };
    const nx = $("[data-next]"); if (nx) nx.onclick = () => { if (PS.i < PS.ids.length - 1) { PS.i++; render(); scrollTo(0, 0); } else go("summary", null, true); };
    const sk = $("[data-skip]"); if (sk) sk.onclick = () => { if (PS.i < PS.ids.length - 1) { PS.i++; render(); scrollTo(0, 0); } else go("summary", null, true); };
  }};
};
VIEWS.summary = () => {
  const ans = PS ? PS.ids.filter(x => PS.answers[x] !== undefined) : [];
  const right = ans.filter(x => PS.answers[x] === QMAP[x].a);
  const wrong = ans.filter(x => PS.answers[x] !== QMAP[x].a);
  let html = '<div class="card"><div class="spread"><div><div class="muted small">' + esc(PS ? PS.title : "") + '</div><div class="kpi">' + pct(right.length, ans.length) + '%</div><div class="muted">' +
    right.length + " de " + ans.length + ' correctas</div></div><div class="row"><button class="btn" data-again>Repetir falladas</button><button class="btn primary" data-home>Terminar</button></div></div></div>';
  if (wrong.length) html += "<h3>Falladas</h3>" + wrong.map(id => reviewItem(id, PS.answers[id])).join("");
  return {title: "Resumen", html, after() {
    $("[data-home]").onclick = () => tab("home");
    $("[data-again]").onclick = () => { if (wrong.length) startPractice({ids: shuffle(wrong), title: "Repetir falladas"}); else toast("¡Sin fallos!"); };
    bindReview();
  }};
};
function reviewItem(id, chosen) {
  const q = QMAP[id]; const ok = chosen === q.a;
  return '<div class="card" style="margin-bottom:12px"><div class="qmeta"><span class="badge">' + DOM[q.d].short + '</span><span class="badge">' + esc(q.t) + "</span>" +
    '<span class="verdict ' + (chosen === undefined ? "" : ok ? "ok" : "ko") + '" style="margin:0 0 0 auto;font-size:.9em">' + (chosen === undefined ? "Sin responder" : ok ? "✔" : "✘") + "</span></div>" +
    "<div><b>" + esc(q.q) + "</b></div>" + (q.c ? '<pre class="code"><code>' + hl(q.c) + "</code></pre>" : "") +
    (chosen !== undefined && !ok ? '<div class="small" style="margin-top:8px;color:var(--ko)">Tu respuesta: <span class="' + (qMono(q) ? "mono" : "") + '">' + esc(q.o[chosen]) + "</span></div>" : "") +
    '<div class="small" style="margin-top:6px;color:var(--ok)">Correcta: <span class="' + (qMono(q) ? "mono" : "") + '">' + esc(q.o[q.a]) + "</span></div>" +
    '<details style="margin-top:8px"><summary class="small muted">Explicación</summary><div class="small" style="margin-top:6px">' + inline(q.e) + "</div></details>" +
    '<div style="margin-top:8px"><button class="star ' + (S.marked[id] ? "on" : "") + '" data-rstar="' + id + '">' + (S.marked[id] ? "★ Marcada" : "☆ Marcar") + "</button></div></div>";
}
function bindReview() {
  document.querySelectorAll("[data-rstar]").forEach(b => b.onclick = () => { const id = b.dataset.rstar; S.marked[id] ? delete S.marked[id] : S.marked[id] = 1; save();
    b.classList.toggle("on", !!S.marked[id]); b.textContent = S.marked[id] ? "★ Marcada" : "☆ Marcar"; });
}

// --- Simulacro
function examIds(n) {
  const total = DOMAINS.reduce((s, d) => s + DOM[d].w, 0);
  const counts = {}; let sum = 0;
  DOMAINS.forEach(d => { counts[d] = Math.round(n * DOM[d].w / total); sum += counts[d]; });
  counts.content += n - sum;     // ajuste de redondeo
  let ids = [];
  DOMAINS.forEach(d => { ids = ids.concat(shuffle(QB.filter(q => q.d === d).map(q => q.id)).slice(0, counts[d])); });
  return shuffle(ids);
}
VIEWS.examSetup = () => {
  let html = "";
  if (S.exam && !S.exam.done) {
    const left = S.exam.end - Date.now();
    html += '<div class="card" style="border-color:var(--warn);margin-bottom:14px"><b>Tienes un simulacro en curso</b><div class="muted small">' + Object.keys(S.exam.answers).length + "/" + S.exam.ids.length +
      " respondidas · " + (left > 0 ? "quedan " + fmtTime(left) : "tiempo agotado") + '</div><div class="row" style="margin-top:10px"><button class="btn primary" data-resume>Continuar</button><button class="btn danger" data-discard>Descartar</button></div></div>';
  }
  html += '<div class="grid g2">' +
    '<div class="card"><h3 style="margin-top:0">Simulacro completo</h3><p class="muted">75 preguntas · 90 minutos · reparto oficial: Admin 23, Contenido 24, Visualización 15, Análisis 13. Sin corrección hasta el final, como en el examen real.</p><button class="btn primary wide" data-full>Empezar (90 min)</button></div>' +
    '<div class="card"><h3 style="margin-top:0">Simulacro corto</h3><p class="muted">30 preguntas · 36 minutos (el mismo ritmo de 72 s por pregunta) y el mismo reparto por dominios.</p><button class="btn wide" data-short>Empezar (36 min)</button></div></div>';
  if (S.exams.length) {
    html += "<h3>Historial</h3>" + histTable(S.exams.slice(-10).reverse());
  }
  html += '<p class="small muted" style="margin-top:16px">Esri no publica una nota de corte fija. Como referencia orientativa, intenta superar el 75–80 % de forma constante antes de presentarte.</p>';
  return {title: "Simulacro", html, after() {
    const st = n => { const begin = () => { S.exam = {ids: examIds(n), i: 0, answers: {}, flags: {}, order: null, start: Date.now(), end: Date.now() + n * 72000, done: false, n};
        S.exam.order = makeOrder(S.exam.ids); save(true); go("exam"); };
      if (S.exam && !S.exam.done) confirmBox("Nuevo simulacro", "Se descartará el simulacro en curso.", "Empezar", begin, true); else begin(); };
    $("[data-full]").onclick = () => st(75); $("[data-short]").onclick = () => st(30);
    const rs = $("[data-resume]"); if (rs) rs.onclick = () => go("exam");
    const ds = $("[data-discard]"); if (ds) ds.onclick = () => confirmBox("Descartar simulacro", "Perderás las respuestas de este simulacro.", "Descartar", () => { S.exam = null; save(true); render(); }, true);
    document.querySelectorAll("[data-exr]").forEach(r => r.onclick = () => go("examResult", {idx: +r.dataset.exr}));
  }};
};
function histTable(list) {
  return '<div class="card"><table class="simple"><tr><th>Fecha</th><th class="num">Nota</th>' + DOMAINS.map(d => '<th class="num">' + DOM[d].ab + "</th>").join("") + '<th class="num">Tiempo</th></tr>' +
    list.map(e => '<tr data-exr="' + S.exams.indexOf(e) + '" style="cursor:pointer"><td>' + fmtDate(e.date) + '</td><td class="num"><b>' + e.score + "%</b></td>" +
      DOMAINS.map(d => '<td class="num">' + (e.by[d] ? pct(e.by[d][0], e.by[d][1]) + "%" : "—") + "</td>").join("") + '<td class="num">' + fmtTime(e.ms) + "</td></tr>").join("") + "</table></div>";
}
VIEWS.exam = () => {
  const E = S.exam; if (!E) return VIEWS.examSetup();
  if (E.done) { view = {name: "examResult", idx: S.exams.length - 1}; return VIEWS.examResult(); }
  const id = E.ids[E.i], q = QMAP[id], chosen = E.answers[id];
  const answered = Object.keys(E.answers).length;
  let html = '<div class="spread small muted"><span>Pregunta ' + (E.i + 1) + " de " + E.ids.length + "</span><span>" + answered + " respondidas</span></div>" +
    '<div class="progress-line"><i style="width:' + pct(answered, E.ids.length) + '%"></i></div>' +
    '<div class="card">' + questionHTML(q, E.order[id], chosen, false) +
    '<div class="navq"><button class="btn" data-prev ' + (E.i ? "" : "disabled") + '>‹ Anterior</button>' +
    '<button class="star ' + (E.flags[id] ? "on" : "") + '" data-flag>' + (E.flags[id] ? "⚑ Marcada para revisar" : "⚐ Revisar luego") + "</button>" +
    (E.i < E.ids.length - 1 ? '<button class="btn primary" data-next>Siguiente ›</button>' : '<button class="btn ok" data-finish>Entregar</button>') + "</div></div>";
  html += '<div class="card" style="margin-top:14px"><div class="spread" style="margin-bottom:10px"><b>Navegación</b><span class="tiny muted">Azul: respondida · punto naranja: para revisar</span></div><div class="qgrid">' +
    E.ids.map((x, k) => '<button class="' + (E.answers[x] !== undefined ? "ans " : "") + (E.flags[x] ? "flag " : "") + (k === E.i ? "cur" : "") + '" data-jump="' + k + '">' + (k + 1) + "</button>").join("") +
    '</div><div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn ok" data-finish2>Entregar simulacro</button></div></div>';
  const left = E.end - Date.now();
  return {title: "Simulacro", hideNav: false, right: '<span class="timer ' + (left < 300000 ? "low" : "") + '" id="tmr">' + fmtTime(left) + "</span>", html, after() {
    document.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => {
      const oi = +b.dataset.opt; if (E.answers[id] === oi) delete E.answers[id]; else E.answers[id] = oi; save(); render(); });
    $("[data-flag]").onclick = () => { E.flags[id] ? delete E.flags[id] : E.flags[id] = 1; save(); render(); };
    const pv = $("[data-prev]"); if (pv) pv.onclick = () => { if (E.i) { E.i--; save(); render(); scrollTo(0, 0); } };
    const nx = $("[data-next]"); if (nx) nx.onclick = () => { E.i++; save(); render(); scrollTo(0, 0); };
    document.querySelectorAll("[data-jump]").forEach(b => b.onclick = () => { E.i = +b.dataset.jump; save(); render(); scrollTo(0, 0); });
    const fin = () => { const pend = E.ids.length - Object.keys(E.answers).length; const fl = Object.keys(E.flags).length;
      confirmBox("Entregar simulacro", (pend ? pend + " preguntas sin responder. " : "Todas respondidas. ") + (fl ? fl + " marcadas para revisar. " : "") + "¿Entregar ahora?", "Entregar", finishExam); };
    document.querySelectorAll("[data-finish],[data-finish2]").forEach(b => b.onclick = fin);
    ticker = setInterval(() => {
      const l = S.exam ? S.exam.end - Date.now() : 0; const t = document.getElementById("tmr");
      if (t) { t.textContent = fmtTime(l); t.classList.toggle("low", l < 300000); }
      if (l <= 0 && S.exam && !S.exam.done) { clearInterval(ticker); toast("Se acabó el tiempo"); finishExam(); }
    }, 1000);
  }};
};
function finishExam() {
  const E = S.exam; if (!E || E.done) return;
  const by = {}; let right = 0;
  E.ids.forEach(id => { const q = QMAP[id]; by[q.d] = by[q.d] || [0, 0]; by[q.d][1]++; const ch = E.answers[id];
    const ok = ch === q.a; if (ok) { right++; by[q.d][0]++; } if (ch !== undefined) record(id, ok); });
  const ms = Math.min(Date.now(), E.end) - E.start;
  S.exams.push({date: Date.now(), n: E.ids.length, right, score: pct(right, E.ids.length), by, ms, ids: E.ids, answers: E.answers});
  if (S.exams.length > 40) S.exams = S.exams.slice(-40);
  E.done = true; S.exam = null; save(true);
  hist.length = 0; view = {name: "examResult", idx: S.exams.length - 1}; render(); scrollTo(0, 0);
}
VIEWS.examResult = () => {
  const e = S.exams[view.idx]; if (!e) return VIEWS.examSetup();
  const f = view.filter || "wrong";
  let html = '<div class="card hero"><div class="spread"><div><div class="muted small">Simulacro · ' + fmtDate(e.date) + '</div><div class="kpi" style="font-size:2.6em">' + e.score + '%</div><div class="muted">' +
    e.right + " de " + e.n + " correctas · " + fmtTime(e.ms) + "</div></div><div class='small' style='max-width:340px'>" +
    (e.score >= 80 ? "Muy buen nivel. Mantén esta nota en varios simulacros seguidos." : e.score >= 70 ? "Cerca. Repasa los dominios con menos aciertos." : "Sigue practicando por dominios y repasa la explicación de cada fallo.") + "</div></div></div>";
  html += '<div class="grid g4" style="margin-top:14px">' + DOMAINS.map(d => { const b = e.by[d] || [0, 0]; const p = pct(b[0], b[1]);
    return '<div class="card"><div class="row"><span class="dot" style="background:' + DOM[d].color + '"></span><b>' + DOM[d].short + '</b></div><div class="kpi">' + p + '%</div><div class="small muted">' + b[0] + "/" + b[1] + '</div><div class="bar" style="margin-top:8px"><i style="width:' + p + "%;background:" + DOM[d].color + '"></i></div></div>'; }).join("") + "</div>";
  html += '<h3>Revisión</h3><div style="margin-bottom:10px">' + [["wrong", "Falladas"], ["blank", "Sin responder"], ["all", "Todas"]].map(([k, l]) => '<span class="chip ' + (f === k ? "on" : "") + '" data-f="' + k + '">' + l + "</span>").join("") + "</div>";
  const list = e.ids.filter(id => { const ch = e.answers[id]; if (f === "wrong") return ch !== undefined && ch !== QMAP[id].a; if (f === "blank") return ch === undefined; return true; });
  html += list.length ? list.map(id => reviewItem(id, e.answers[id])).join("") : '<p class="muted">No hay preguntas en este filtro.</p>';
  html += '<div class="row" style="margin-top:14px"><button class="btn primary" data-wr>Practicar las falladas</button><button class="btn" data-home>Inicio</button></div>';
  return {title: "Resultado del simulacro", html, after() {
    document.querySelectorAll("[data-f]").forEach(c => c.onclick = () => { view.filter = c.dataset.f; render(); });
    $("[data-home]").onclick = () => tab("home");
    $("[data-wr]").onclick = () => { const w = e.ids.filter(id => e.answers[id] !== QMAP[id].a); w.length ? startPractice({ids: shuffle(w), title: "Falladas del simulacro"}) : toast("¡Sin fallos!"); };
    bindReview();
  }};
};

// --- Tarjetas
VIEWS.cards = () => {
  if (!view.sel) view.sel = ["all"];
  if (view.i == null) { view.deck = buildDeck(view.sel, view.only); view.i = 0; view.flip = false; }
  const deck = view.deck; const c = CARDS[deck[view.i]];
  const known = CARDS.filter(x => S.cards[x.id] === "k").length;
  let html = '<div style="margin-bottom:10px">' + [["all", "Todas"], ...DOMAINS.map(d => [d, DOM[d].short])].map(([k, l]) => '<span class="chip ' + (view.sel.includes(k) ? "on" : "") + '" data-cs="' + k + '">' + l + "</span>").join("") +
    '<span class="chip ' + (view.only ? "on" : "") + '" data-only>Solo por repasar</span></div>';
  if (!c) html += '<div class="card"><p>No hay tarjetas en esta selección. ' + (view.only ? "¡Te las sabes todas! 🎉" : "") + "</p></div>";
  else {
    html += '<div class="spread small muted"><span>Tarjeta ' + (view.i + 1) + " de " + deck.length + "</span><span>Sabidas: " + known + "/" + CARDS.length + "</span></div>" +
      '<div class="progress-line"><i style="width:' + pct(view.i + 1, deck.length) + '%"></i></div>' +
      '<div class="card flash ' + (view.flip ? "back" : "") + '" data-flip><div class="row" style="margin-bottom:12px"><span class="dot" style="background:' + DOM[c.d].color + '"></span><span class="badge">' + DOM[c.d].short + "</span></div>" +
      '<div class="side ' + (view.flip ? "mono" : "") + '">' + esc(view.flip ? c.a : c.q) + '</div><div class="hint">' + (view.flip ? "Toca para ver la pregunta" : "Toca para ver la respuesta") + "</div></div>" +
      '<div class="navq"><button class="btn" data-cprev ' + (view.i ? "" : "disabled") + '>‹</button><button class="btn danger" data-ck="r">Repasar</button><button class="btn ok" data-ck="k">La sé</button><button class="btn" data-cnext>›</button></div>';
  }
  return {title: "Tarjetas", html, after() {
    document.querySelectorAll("[data-cs]").forEach(b => b.onclick = () => { const k = b.dataset.cs;
      if (k === "all") view.sel = ["all"]; else { let s = view.sel.filter(x => x !== "all"); s = s.includes(k) ? s.filter(x => x !== k) : [...s, k]; view.sel = s.length ? s : ["all"]; }
      view.i = null; render(); });
    const on = $("[data-only]"); on.onclick = () => { view.only = !view.only; view.i = null; render(); };
    const fl = $("[data-flip]"); if (fl) fl.onclick = () => { view.flip = !view.flip; render(); };
    const nx = () => { if (view.i < view.deck.length - 1) { view.i++; view.flip = false; render(); } else { toast("Fin del mazo · se baraja de nuevo"); view.i = null; render(); } };
    const p = $("[data-cprev]"); if (p) p.onclick = () => { if (view.i) { view.i--; view.flip = false; render(); } };
    const n = $("[data-cnext]"); if (n) n.onclick = nx;
    document.querySelectorAll("[data-ck]").forEach(b => b.onclick = () => { S.cards[c.id] = b.dataset.ck; save(); nx(); });
  }};
};
function buildDeck(sel, only) {
  const idx = CARDS.map((c, i) => [c, i]).filter(([c]) => (sel.includes("all") || sel.includes(c.d)) && (!only || S.cards[c.id] !== "k")).map(([, i]) => i);
  return shuffle(idx);
}

// --- Progreso y ajustes
VIEWS.stats = () => {
  const all = domStats(); const r = readiness();
  let html = '<div class="grid g4">' +
    '<div class="card"><div class="small muted">Aciertos ponderados</div><div class="kpi">' + (all.seen ? r.acc + "%" : "—") + '</div><div class="tiny muted">Última respuesta de cada pregunta, ponderada por el peso del dominio</div></div>' +
    '<div class="card"><div class="small muted">Cobertura</div><div class="kpi">' + all.cov + '%</div><div class="tiny muted">' + all.seen + " de " + all.total + " preguntas vistas</div></div>" +
    '<div class="card"><div class="small muted">Fallos pendientes</div><div class="kpi">' + wrongIds().length + '</div><div class="tiny muted">Salen de la lista al acertarlas</div></div>' +
    '<div class="card"><div class="small muted">Simulacros</div><div class="kpi">' + S.exams.length + '</div><div class="tiny muted">' + (S.exams.length ? "Mejor: " + Math.max(...S.exams.map(e => e.score)) + "%" : "Aún ninguno") + "</div></div></div>";
  html += '<h3>Por dominio</h3><div class="card"><table class="simple"><tr><th>Dominio</th><th class="num">Peso</th><th class="num">Vistas</th><th class="num">Aciertos</th><th>Tema más flojo</th></tr>' +
    DOMAINS.map(d => { const s = domStats(d); return '<tr><td><span class="dot" style="background:' + DOM[d].color + '"></span> ' + DOM[d].short + '</td><td class="num">' + DOM[d].w + '%</td><td class="num">' + s.seen + "/" + s.total + '</td><td class="num"><b>' + (s.seen ? s.acc + "%" : "—") + "</b></td><td class='small'>" + esc(weakTopic(d)) + "</td></tr>"; }).join("") + "</table></div>";
  if (S.exams.length) {
    html += "<h3>Evolución de los simulacros</h3><div class='card'>" + chart(S.exams.map(e => e.score)) + "</div>";
    html += "<h3>Historial</h3>" + histTable(S.exams.slice(-15).reverse());
  }
  html += '<h3>Ajustes</h3><div class="card">' +
    '<div class="spread"><span>Tema</span><span>' + [["dark", "Oscuro"], ["light", "Claro"]].map(([k, l]) => '<span class="chip ' + (S.settings.theme === k ? "on" : "") + '" data-th="' + k + '">' + l + "</span>").join("") + "</span></div>" +
    '<div class="spread"><span>Tamaño de letra</span><span>' + [[0.9, "A-"], [1, "A"], [1.15, "A+"], [1.3, "A++"]].map(([k, l]) => '<span class="chip ' + (S.settings.font === k ? "on" : "") + '" data-fs="' + k + '">' + l + "</span>").join("") + "</span></div>" +
    '<div class="spread"><span>Barajar opciones de respuesta</span><span>' + [[true, "Sí"], [false, "No"]].map(([k, l]) => '<span class="chip ' + (S.settings.shuffle === k ? "on" : "") + '" data-sh="' + k + '">' + l + "</span>").join("") + "</span></div>" +
    '<div class="sep"></div><div class="row"><button class="btn" data-exp>Exportar progreso</button><button class="btn" data-imp>Importar progreso</button><button class="btn danger" data-reset>Borrar progreso</button></div>' +
    '<p class="tiny muted" style="margin-top:10px">El progreso se guarda en la tablet. Expórtalo antes de desinstalar o de cambiar de dispositivo. Banco: ' + QB.length + " preguntas · " + CARDS.length + " tarjetas · versión " + (window.APP_VERSION || "") + ".</p></div>";
  return {title: "Progreso", html, after() {
    document.querySelectorAll("[data-th]").forEach(b => b.onclick = () => { S.settings.theme = b.dataset.th; save(); render(); });
    document.querySelectorAll("[data-fs]").forEach(b => b.onclick = () => { S.settings.font = +b.dataset.fs; save(); render(); });
    document.querySelectorAll("[data-sh]").forEach(b => b.onclick = () => { S.settings.shuffle = b.dataset.sh === "true"; save(); render(); });
    document.querySelectorAll("[data-exr]").forEach(r => r.onclick = () => go("examResult", {idx: +r.dataset.exr}));
    $("[data-exp]").onclick = exportProgress; $("[data-imp]").onclick = importProgress;
    $("[data-reset]").onclick = () => confirmBox("Borrar progreso", "Se borrarán respuestas, marcadas, tarjetas y simulacros. No se puede deshacer.", "Borrar todo", () => {
      const st = S.settings; S = defaultState(); S.settings = st; save(true); render(); toast("Progreso borrado"); }, true);
  }};
};
function weakTopic(d) {
  const t = {}; QB.filter(q => q.d === d).forEach(q => { const a = S.ans[q.id]; if (!a) return; t[q.t] = t[q.t] || [0, 0]; t[q.t][1]++; if (a.last) t[q.t][0]++; });
  const arr = Object.entries(t).filter(([, v]) => v[1] >= 2).map(([k, v]) => [k, v[0] / v[1]]).sort((a, b) => a[1] - b[1]);
  return arr.length ? arr[0][0] + " (" + Math.round(arr[0][1] * 100) + "%)" : "—";
}
function chart(vals) {
  const W = 640, H = 180, P = 28; const n = vals.length; const x = i => P + (n === 1 ? (W - 2 * P) / 2 : i * (W - 2 * P) / (n - 1)); const y = v => H - P - v / 100 * (H - 2 * P);
  let s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" width="100%" preserveAspectRatio="xMidYMid meet">';
  [0, 50, 75, 100].forEach(g => { s += '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="var(--line)" stroke-dasharray="' + (g === 75 ? "4 4" : "0") + '"/><text x="2" y="' + (y(g) + 4) + '">' + g + "</text>"; });
  s += '<polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="' + vals.map((v, i) => x(i) + "," + y(v)).join(" ") + '"/>';
  vals.forEach((v, i) => { s += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="4" fill="var(--acc)"/>'; });
  return s + "</svg>";
}
function exportProgress() {
  const data = JSON.stringify(S);
  try { if (window.AndroidStore && window.AndroidStore.share) { window.AndroidStore.share(data, "progreso_epya2026.json"); return; } } catch (e) {}
  try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], {type: "application/json"})); a.download = "progreso_epya2026.json"; a.click(); return; } catch (e) {}
  modal("<h3>Exportar progreso</h3><p class='small muted'>Copia este texto y guárdalo.</p><textarea readonly>" + esc(data) + "</textarea><div class='row' style='justify-content:flex-end;margin-top:10px'><button class='btn' data-x>Cerrar</button></div>", (bg, close) => { $("[data-x]", bg).onclick = close; });
}
function applyImported(txt) {
  try { const o = JSON.parse(txt); if (!o || typeof o.ans !== "object") throw new Error("formato");
    confirmBox("Importar progreso", "Se sustituirá el progreso actual por el del archivo (" + Object.keys(o.ans).length + " preguntas respondidas, " + (o.exams || []).length + " simulacros).", "Importar", () => {
      S = Object.assign(defaultState(), o); save(true); hist.length = 0; view = {name: "stats"}; render(); toast("Progreso importado"); });
  } catch (e) { toast("El archivo no es un progreso válido"); }
}
window.onImportedText = applyImported;
function importProgress() {
  try { if (window.AndroidStore && window.AndroidStore.openImport) { window.AndroidStore.openImport(); return; } } catch (e) {}
  modal("<h3>Importar progreso</h3><p class='small muted'>Pega el contenido de un archivo exportado. Sustituirá el progreso actual.</p><textarea data-ta placeholder='{\"v\":1, ...}'></textarea>" +
    "<div class='row' style='justify-content:flex-end;margin-top:10px'><button class='btn ghost' data-x>Cancelar</button><button class='btn primary' data-ok>Importar</button></div>", (bg, close) => {
    $("[data-x]", bg).onclick = close;
    $("[data-ok]", bg).onclick = () => { const txt = $("[data-ta]", bg).value; close(); applyImported(txt); };
  });
}

// ---------- Arranque ----------
document.addEventListener("keydown", e => {
  if (e.key === "Escape") back();
  if (view.name === "practice" || view.name === "exam") {
    const k = e.key.toUpperCase(); const pos = LET.indexOf(k);
    if (pos >= 0 && pos < 4) { const b = document.querySelectorAll("[data-opt]")[pos]; if (b && !b.disabled) b.click(); }
    if (e.key === "ArrowRight" || e.key === "Enter") { const b = $("[data-next]") || $("[data-skip]"); if (b) b.click(); }
    if (e.key === "ArrowLeft") { const b = $("[data-prev]"); if (b && !b.disabled) b.click(); }
  }
});
document.addEventListener("visibilitychange", () => { if (document.hidden) save(true); });
window.addEventListener("pagehide", () => save(true));
render();
