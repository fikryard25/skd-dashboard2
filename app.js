(function () {
"use strict";
const $ = id => document.getElementById(id);
const KEY = "skd-tracker-v1";
const MAXS = { twk: 150, tiu: 175, tkp: 225 };
/* Diisi ulang oleh rebuild() dari profil pengguna. */
let PLAN = [], byDate = {}, IDX = {}, P = {}, FM = { pass: { twk: 65, tiu: 80, tkp: 166 }, total: null }, WEAK = "TIU", TARGET = 350, SKD = new Date(2027, 1, 2), MILES = [], selDay = null;
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const HARI_L = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BULAN_L = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const CAT_COL = { TIU: "var(--purple)", TWK: "var(--purple2)", TKP: "var(--orange)", Tryout: "var(--green)", Tambahan: "var(--yellow)", Lainnya: "#4a4a52" };
const MOODS = [["😣", "Capek"], ["😕", "Kurang"], ["😐", "Biasa"], ["🙂", "Oke"], ["😃", "Semangat"]];
const VIEWS = { ringkasan: ["Ringkasan", "Progres belajar SKD kamu sekilas"], harian: ["Belajar Harian", "Kegiatan, latihan soal, dan referensi per tanggal"], jadwal: ["Jadwal", "Rencana belajar sampai SKD"], tryout: ["Progres Skor", "Tryout untuk posisimu, latihan untuk arah perbaikan"], tiu: ["Latihan TIU", "Paket 35 soal seperti SKD asli · tidak masuk target harian"], pelamar: ["Pelamar CPNS", "Jumlah pelamar dan submit CPNS 2026 per instansi"], referensi: ["Referensi", "Tempat latihan dan bahan belajar"], pengaturan: ["Pengaturan", "Profil, formasi incaran, dan jadwal belajar"] };

/* ---------- state ---------- */
let S = load(), BKC = null, RECC = null;
function load() {
  let x = null; try { x = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  return Object.assign({ done: {}, min: {}, mood: {}, tryouts: [], extra: {}, ans: {}, myrefs: [], bk: {}, qt: {}, rs: {}, tiu: {} }, x && x.done ? x : {});
}
function save() { BKC = RECC = null; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (window.SKDSync) window.SKDSync.push(S); }
/* Jembatan untuk sync.js (Firebase): baca state, ganti state dari cloud tanpa memicu upload ulang. */
window.SKD = {
  get: () => S,
  replace(x) { const had = JSON.stringify(S.profile || null); S = Object.assign({ done: {}, min: {}, mood: {}, tryouts: [], extra: {}, ans: {}, myrefs: [], bk: {}, qt: {}, rs: {}, tiu: {} }, x); BKC = RECC = null; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (JSON.stringify(S.profile || null) !== had) { rebuild(); if (S.profile) closeOnboarding(); if (view === "pengaturan") renderSettings(); } renderAll(); },
  toast: m => toast(m),
  ask: o => ask(o)
};

/* ---------- utils ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = s => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c); };
const fmt = s => { const d = parse(s); return `${d.getDate()} ${BULAN[d.getMonth()]}`; };
const fmtL = s => { const d = parse(s); return `${HARI_L[d.getDay()]}, ${d.getDate()} ${BULAN_L[d.getMonth()]} ${d.getFullYear()}`; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = n => n == null ? "–" : Number(n).toLocaleString("id-ID");
const total = t => (+t.twk || 0) + (+t.tiu || 0) + (+t.tkp || 0);
const TODAY = iso(new Date());
const wajib = p => p.t !== "Opsional" && p.t !== "Istirahat";
const focusDay = () => byDate[TODAY] ? TODAY : (TODAY < PLAN[0].d ? PLAN[0].d : PLAN[PLAN.length - 1].d);
let quizCache = {};
const quizFor = d => quizCache[d] || (quizCache[d] = SKDQuiz.forDay(byDate[d], IDX[d]));
function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1800); }
function catsOf(f) { if (/tryout/i.test(f)) return ["Tryout"]; const c = ["TIU", "TWK", "TKP"].filter(k => f.includes(k)); return c.length ? c : ["Lainnya"]; }
const isCorrect = (q, a) => q.points ? q.points[a] === 5 : a === q.answer;
function quizStats(d) { const qs = quizFor(d).questions; let a = 0, c = 0; qs.forEach(q => { const v = S.ans[q.id]; if (v != null) { a++; if (isCorrect(q, v)) c++; } }); return { n: qs.length, a, c }; }
function statusOf(r) { return r < 1 ? ["sl", "Sangat longgar"] : r < 3 ? ["l", "Longgar"] : r < 6 ? ["s", "Sedang"] : r < 12 ? ["k", "Ketat"] : ["sk", "Sangat ketat"]; }

/* Soal latihan satu hari (termasuk soal ulang di hari buku kesalahan) + rinciannya. */
const isReviewDay = p => /Buku kesalahan|ganti sesi|ringan/.test(p.f);
function dayQs(d) { const p = byDate[d]; if (!p) return []; return (isReviewDay(p) ? reviewQuestions(d) : []).concat(quizFor(d).questions); }
function dayQStats(d) { const qs = dayQs(d); let a = 0, c = 0; const g = { TIU: 0, TWK: 0, TKP: 0 }; qs.forEach(q => { g[q.group] = (g[q.group] || 0) + 1; const v = S.ans[q.id]; if (v != null) { a++; if (isCorrect(q, v)) c++; } }); return { n: qs.length, a, c, g }; }
const mixText = s => `${s.n} soal · ${["TIU", "TWK", "TKP"].filter(k => s.g[k]).map(k => s.g[k] + " " + k).join(" · ")}`;
/* Sesi wajib yang terlewat dalam 7 hari sebelum hari ini (paling baru dulu). */
function missedSessions() {
  const lim = iso(new Date(parse(TODAY).getTime() - 7 * 864e5));
  return PLAN.filter(p => p.d < TODAY && p.d >= lim && wajib(p) && !S.done[p.d]).reverse();
}
/* Teks kegiatan utama; hari opsional "ganti sesi" menyebut sesi yang bolos. */
function focusText(p) {
  if (p.d === TODAY && p.t === "Opsional" && /ganti sesi/.test(p.f)) {
    const m = missedSessions();
    if (m.length) return `Opsional: ganti sesi ${HARI[parse(m[0].d).getDay()]} ${fmt(m[0].d)} (${m[0].f})` + (m.length > 1 ? ` dan ${m.length - 1} sesi lainnya` : "");
  }
  return p.f;
}
function missedHTML() {
  const m = missedSessions(); if (!m.length) return "";
  return `<div class="missed"><div class="mh"><svg viewBox="0 0 24 24"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>${m.length} sesi terlewat</div>${m.slice(0, 3).map(p => `<a class="mr" href="#harian/${p.d}"><span><b>${HARI[parse(p.d).getDay()]}, ${fmt(p.d)}</b> · ${esc(p.f)}</span><em>Kejar ›</em></a>`).join("")}${m.length > 3 ? `<span class="sub small">+${m.length - 3} sesi lainnya</span>` : ""}</div>`;
}

/* Pop-up konfirmasi buatan sendiri (pengganti confirm/alert bawaan browser). */
let dlgDone = null;
function ask({ title, body = "", ok = "Lanjut", cancel = "Batal" }) {
  $("dlgTitle").textContent = title; $("dlgBody").innerHTML = body; $("dlgOk").textContent = ok;
  $("dlgCancel").style.display = cancel ? "" : "none"; $("dlgCancel").textContent = cancel || "";
  $("dlg").classList.add("open"); setTimeout(() => $("dlgOk").focus(), 30);
  return new Promise(r => { dlgDone = v => { $("dlg").classList.remove("open"); dlgDone = null; r(v); }; });
}
$("dlgOk").onclick = () => dlgDone && dlgDone(true);
$("dlgCancel").onclick = () => dlgDone && dlgDone(false);
$("dlg").onclick = e => { if (e.target === $("dlg") && dlgDone) dlgDone(false); };
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (dlgDone) return dlgDone(false);
  document.querySelectorAll(".rmenu").forEach(m => m.remove());
  ["actModal", "modal", "refModal"].forEach(id => { const m = $(id); if (m && m.classList.contains("open")) m.classList.remove("open"); });
});

function toggle(d) { if (S.done[d]) delete S.done[d]; else S.done[d] = true; save(); renderAll(); if (S.done[d] && d === TODAY) fireCelebrate(); else toast(S.done[d] ? "Mantap, tercatat selesai ✓" : "Tanda selesai dihapus"); }

/* ---------- router ---------- */
let view = "ringkasan";
function route() {
  const h = (location.hash || "#ringkasan").slice(1).split("/");
  view = VIEWS[h[0]] ? h[0] : "ringkasan";
  if (view === "harian" && h[1] && byDate[h[1]]) selDay = h[1];
  if (view === "tryout") setPTab(h[1] === "latihan" || h[1] === "riwayat" ? h[1] : "tryout");
  if (view !== "tiu" && typeof tiuStop === "function") tiuStop();
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + view));
  document.querySelectorAll("#nav a, #bottomNav a").forEach(a => a.classList.toggle("on", a.dataset.v === view));
  $("viewTitle").textContent = VIEWS[view][0]; $("viewSub").textContent = VIEWS[view][1];
  renderAll(); window.scrollTo(0, 0);
  if (view === "pelamar" && !pelamar.loaded) loadPelamar();
}
$("bottomNav").innerHTML = $("nav").innerHTML; document.querySelectorAll("#bottomNav a").forEach(a => a.setAttribute("aria-label", a.textContent.trim()));
/* Sidebar bisa diperkecil (ikon saja). Pilihan disimpan di perangkat ini; tanpa pilihan, layar ≤1280px otomatis kecil. */
const SIDE_KEY = "skd-side";
function applySide() {
  let pref = null; try { pref = localStorage.getItem(SIDE_KEY); } catch (e) {}
  const mini = pref ? pref === "mini" : window.innerWidth <= 1280;
  document.body.classList.toggle("side-mini", mini);
  $("sideTog").title = $("sideTog").ariaLabel = mini ? "Perlebar menu" : "Perkecil menu";
  document.querySelectorAll("#nav a").forEach(a => a.title = mini ? a.textContent.trim() : "");
}
$("sideTog").onclick = () => { const mini = !document.body.classList.contains("side-mini"); try { localStorage.setItem(SIDE_KEY, mini ? "mini" : "full"); } catch (e) {} applySide(); setTimeout(() => window.dispatchEvent(new Event("resize")), 220); };
applySide();
rebuild();
window.addEventListener("hashchange", route);
const openDay = d => { location.hash = "#harian/" + d; };

/* ---------- ringkasan ---------- */
function renderTop() {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const days = Math.round((SKD - now) / 864e5);
  $("countdown").textContent = Math.max(days, 0);
  $("countdownLbl").textContent = days > 0 ? "hari lagi menuju SKD" : "SKD sudah dimulai, semangat!";
  const w = PLAN.filter(wajib), dn = w.filter(p => S.done[p.d]).length;
  $("statDone").innerHTML = `${dn}<small>/${w.length}</small>`; $("statDoneSub").textContent = `dari ${w.length} sesi wajib`;
  const bt = S.tryouts.length ? S.tryouts.reduce((x, t) => total(t) > total(x) ? t : x) : null;
  $("statBest").textContent = bt ? total(bt) : "–"; $("statBestSub").textContent = bt ? "tryout " + fmt(bt.date) : "belum ada tryout";
  const R = practiceRecs(), a = R.reduce((x, r) => x + r.w, 0), c = R.reduce((x, r) => x + r.c, 0);
  $("statAcc").innerHTML = a ? `${Math.round(c / a * 100)}<small>%</small>` : "–"; $("statAccSub").textContent = a ? `${nf(Math.round(a))} soal` : "belum ada latihan";
}
function renderToday() {
  const d = focusDay(), p = byDate[d], s = dayQStats(d), ex = S.extra[d] || [];
  $("todayDate").textContent = (d === TODAY ? "Hari ini · " : "") + `${HARI[parse(d).getDay()]}, ${fmt(d)}`;
  const ck = `<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>`;
  let h = `<div class="task tbox"><div class="tx"><span class="tag ${p.t}">${p.t}</span><div class="tf">${esc(focusText(p))}</div>${p.n ? `<span class="tn">${esc(p.n)}</span>` : ""}</div></div>`;
  if (d === TODAY) h += missedHTML();
  h += ex.slice(0, 2).map((e, k) => `<div class="task tbox ex ${e.done ? "on" : ""}" data-k="${k}"><span class="cb ${e.done ? "on" : ""}">${ck}</span><div class="tx"><span>${esc(e.text)}</span></div>${e.min ? `<small class="sub small">${e.min} mnt</small>` : ""}</div>`).join("");
  if (ex.length > 2) h += `<a class="tmore" href="#harian/${d}">+${ex.length - 2} kegiatan lainnya ›</a>`;
  if (d === TODAY) bkKeep(d);
  const bu = bkUnit(bkMap()[d]);
  if (bu) { const bx = (S.bk || {})[d]; h += `<a class="task tbox qz bkq" href="#harian/${d}"><div class="tx"><span>Latihan booklet · ${esc(BK_LBL[bu.t] || bu.t)}</span><small>${esc(bu.f.replace(/\.pdf$/i, ""))} · hal. ${bu.a}${bu.b > bu.a ? "–" + bu.b : ""}</small></div><b>${bkDone(d) ? bkResText(bu, bx.r).replace(/<[^>]+>/g, "").split(" · ")[0] + " ✓" : "Isi skor ›"}</b></a>`; }
  if (s.n) h += `<a class="task tbox qz" href="#harian/${d}"><div class="tx"><span>Latihan soal hari ini</span><small>${mixText(s)}</small></div><b>${s.a}/${s.n} dijawab</b></a>`;
  $("todayList").innerHTML = h;
  $("todayList").querySelectorAll(".ex").forEach(el => el.onclick = () => { const e = S.extra[d][+el.dataset.k]; e.done = !e.done; save(); renderAll(); toast(e.done ? "Kegiatan selesai ✓" : "Tanda selesai dihapus"); });
  const b = $("todayDone"); b.textContent = S.done[d] ? "✓ Selesai" : "Tandai selesai"; b.classList.toggle("is-done", !!S.done[d]);
  b.onclick = () => { if (!S.done[d] && p.t === "Tryout") { S.done[d] = true; save(); renderAll(); openModal(d); } else toggle(d); };
}
function chartSVG(T, H, W) {
  const pl = 40, pb = 26, pt = 30, max = 550;
  const cap = Math.max(4, Math.floor((W - pl) / 64)), show = T.slice(-cap), n = show.length, slot = (W - pl) / Math.max(n, Math.min(cap, 8)), bw = Math.min(slot * .55, 56);
  const y = v => pt + (H - pt - pb) * (1 - v / max);
  let g = "";
  [0, 100, 200, 300, 400, 500].forEach(v => { g += `<text x="0" y="${y(v) + 4}" fill="#5c5c64" font-size="11">${v}</text><line x1="${pl}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#1f1f23"/>`; });
  g += `<line x1="${pl}" x2="${W}" y1="${y(TARGET)}" y2="${y(TARGET)}" stroke="#f4f4f5" stroke-dasharray="6 6" opacity=".55"/><text x="${W}" y="${y(TARGET) - 8}" fill="#8b8b93" font-size="11" text-anchor="end">target ${TARGET}</text>`;
  const best = show.reduce((bi, t, i, a) => total(t) > total(a[bi]) ? i : bi, 0);
  show.forEach((t, i) => {
    const x = pl + slot * i + (slot - bw) / 2, tot = total(t), cid = "clip" + H + "_" + i; let base = 0;
    g += `<clipPath id="${cid}"><rect x="${x}" y="${y(tot)}" width="${bw}" height="${y(0) - y(tot)}" rx="${Math.min(10, bw / 4)}"/></clipPath><g clip-path="url(#${cid})">`;
    [["twk", "#b9b0ff"], ["tiu", "#8b7cf6"], ["tkp", "#ff5a2c"]].forEach(([k, c]) => { const v = +t[k] || 0; g += `<rect x="${x}" y="${y(base + v)}" width="${bw}" height="${Math.max(y(base) - y(base + v), 0)}" fill="${c}"/><rect x="${x}" y="${y(base + v)}" width="${bw}" height="1" fill="#141416" opacity="${base + v < tot ? .6 : 0}"/>`; base += v; });
    g += `</g>`;
    g += `<rect class="bar" data-i="${S.tryouts.indexOf(t)}" x="${x}" y="${y(base)}" width="${bw}" height="${y(0) - y(base)}" fill="transparent" style="cursor:pointer"><title>Klik untuk ubah</title></rect>`;
    g += i === best ? `<rect x="${x + bw / 2 - 24}" y="${y(base) - 30}" width="48" height="22" rx="8" fill="#2a2640" stroke="#4b4380"/><text x="${x + bw / 2}" y="${y(base) - 15}" fill="#f4f4f5" font-size="12" text-anchor="middle">${total(t)}</text>` : `<text x="${x + bw / 2}" y="${y(base) - 8}" fill="#8b8b93" font-size="11" text-anchor="middle">${total(t)}</text>`;
    g += `<text x="${x + bw / 2}" y="${H - 6}" fill="#8b8b93" font-size="11" text-anchor="middle">${fmt(t.date)}</text>`;
  });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
/* Ambang batas sesuai jenis formasi: umum per bagian, jalur khusus TIU + total. */
function gaps(t) {
  const g = Object.keys(FM.pass).map(k => ({ n: k.toUpperCase(), gap: (+t[k] || 0) - FM.pass[k] }));
  if (FM.total) g.push({ n: "total", gap: total(t) - FM.total });
  return g.sort((a, b) => a.gap - b.gap);
}
function passText() { return (FM.total ? `Ambang batas ${FM.label}: TIU ≥ ${FM.pass.tiu} dan total ≥ ${FM.total}` : `Ambang batas SKD CPNS 2026: TWK ${FM.pass.twk} · TIU ${FM.pass.tiu} · TKP ${FM.pass.tkp}`) + "."; }
function insightText(T) {
  if (!T.length) return `Target skormu <b>${TARGET}</b>. ${FM.total ? `Untuk formasi ${esc(FM.label.toLowerCase())}, TIU minimal <b>${FM.pass.tiu}</b> dan total minimal <b>${FM.total}</b>.` : "Tiap bagian juga harus lolos ambang batasnya sendiri (TWK 65, TIU 80, TKP 166)."}`;
  const last = T[T.length - 1], diff = total(last) - total(T[0]), weak = gaps(last)[0];
  let m = T.length > 1 ? `Skor ${diff >= 0 ? "naik" : "turun"} <b>${diff >= 0 ? "+" : ""}${diff}</b> sejak tryout pertama. ` : `Skor awalmu <b>${total(last)}</b>. `;
  return m + (weak.gap < 0 ? `${weak.n === "total" ? "Total skor" : "Bagian <b>" + weak.n + "</b>"} masih <b>${-weak.gap} poin</b> di bawah ambang batas, prioritaskan ini.` : total(last) >= TARGET ? "Sudah lolos ambang batas dan total di atas target. Pertahankan!" : `Sudah lolos ambang batas. Kejar total ke <b>${TARGET}+</b>.`);
}
function renderChart(boxId, insId, H) {
  const T = [...S.tryouts].sort((a, b) => a.date.localeCompare(b.date)), box = $(boxId);
  const W = Math.max(Math.floor(box.clientWidth || box.parentElement.clientWidth - 52), 260);
  box.innerHTML = T.length ? `<div class="chartbox ${H > 260 ? "tall" : ""}">${chartSVG(T, H, W)}</div>` : `<div class="empty"><div><b>Belum ada skor tryout</b><span class="sub">${(() => { const n = PLAN.find(p => p.t === "Tryout" && p.d >= TODAY); return n ? `Tryout berikutnya dijadwalkan ${fmt(n.d)}. ` : ""; })()}Tekan "+ Catat skor tryout".</span></div></div>`;
  box.querySelectorAll(".bar").forEach(b => b.onclick = () => openModal(null, +b.dataset.i));
  $(insId).innerHTML = insightText(T);
}
function renderHeat() {
  const start = parse(PLAN[0].d); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = parse(PLAN[PLAN.length - 1].d);
  let cells = "", head = "", d = new Date(start), w = 0;
  while (d <= end || (d.getDay() + 6) % 7 !== 0) {
    const s = iso(d), p = byDate[s]; let cls = "none";
    if (p) {
      if (S.done[s]) cls = wajib(p) ? "done" : "opt-done";
      else if (s >= TODAY || !wajib(p)) cls = p.t === "Istirahat" ? "rest" : "future";
      else cls = "miss";
      if (s === TODAY) cls += " today";
    }
    cells += `<div class="hc ${cls}" ${p ? `data-d="${s}" title="${esc(fmt(s) + ": " + p.f)}"` : ""}></div>`;
    if ((d.getDay() + 6) % 7 === 0) { head += `<span>${w === 0 || d.getDate() <= 7 ? BULAN[d.getMonth()] : ""}</span>`; w++; }
    d.setDate(d.getDate() + 1);
  }
  $("heat").innerHTML = `<div class="weekhead" style="grid-template-columns:repeat(${w},1fr)">${head}</div><div class="heat"><div class="days"><span>Sen</span><span></span><span>Rab</span><span></span><span>Jum</span><span></span><span>Min</span></div><div class="cols" style="grid-template-columns:repeat(${w},1fr)">${cells}</div></div>
  <div class="hlegend"><span><i style="background:var(--green)"></i>Selesai</span><span><i style="background:#1f8a58"></i>Opsional selesai</span><span><i style="background:rgba(255,107,107,.32)"></i>Terlewat</span><span><i style="background:#1b1b1e;border:1px solid #26262a"></i>Akan datang</span></div>`;
  $("heat").querySelectorAll(".hc[data-d]").forEach(c => c.onclick = () => openDay(c.dataset.d));
}
function renderTime() {
  const acc = { TIU: 0, TWK: 0, TKP: 0, Tryout: 0, Tambahan: 0, Lainnya: 0 };
  PLAN.forEach(p => {
    if (S.done[p.d]) { const m = S.min[p.d] ?? p.m, c = catsOf(p.f); c.forEach(k => acc[k] += m / c.length); }
    (S.extra[p.d] || []).forEach(e => { if (e.done) acc.Tambahan += +e.min || 0; });
  });
  const tot = Object.values(acc).reduce((a, b) => a + b, 0);
  $("timeTotal").innerHTML = `${Math.floor(tot / 60)} jam ${Math.round(tot % 60)} menit <span>dari sesi yang sudah selesai</span>`;
  $("timeBar").innerHTML = tot ? Object.keys(acc).filter(k => acc[k] > 0).map(k => `<div style="flex:${acc[k]};background:${CAT_COL[k]}" title="${k}: ${Math.round(acc[k])} mnt"></div>`).join("") : `<div style="flex:1;background:#202024"></div>`;
  $("timeLegend").innerHTML = ["TIU", "TWK", "TKP", "Tryout", "Tambahan"].map(k => `<span><i style="background:${CAT_COL[k]}"></i>${k} · ${Math.round(acc[k])} mnt</span>`).join("");
}
function renderMood() {
  const d = focusDay(), m = S.mood[d];
  $("moods").innerHTML = MOODS.map(([e, l], i) => `<button class="${m === i ? "on" : ""}" data-i="${i}"><span class="e">${e}</span>${l}</button>`).join("");
  $("moods").querySelectorAll("button").forEach(b => b.onclick = () => { S.mood[d] = +b.dataset.i; save(); renderMood(); });
  const pct = m == null ? 0 : m / 4;
  $("moodFill").style.width = `calc((100% - 28px) * ${pct})`;
  const k = $("moodKnob"); k.style.display = m == null ? "none" : "block"; k.style.left = `calc(14px + (100% - 28px) * ${pct})`;
}
function renderMile() {
  const now = parse(TODAY);
  $("mile").innerHTML = MILES.map(m => {
    const dd = Math.round((parse(m.d) - now) / 864e5), dark = /yellow|green/.test(m.c);
    return `<div class="mi ${dd < 0 ? "past" : ""}"><div class="mico" style="background:${m.c};color:${dark ? "#111" : "#fff"}"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></div><div><div class="t">${m.t}</div><div class="d">${m.s}</div></div><span class="left">${dd < 0 ? "lewat" : dd === 0 ? "hari ini" : dd + " hari lagi"}</span></div>`;
  }).join("");
}

/* ---------- pelamar ---------- */
const pelamar = { data: PELAMAR_SNAPSHOT, loaded: false, sort: { k: "rasio", dir: -1 } };
async function loadPelamar(force) {
  pelamar.loaded = true; $("pAsOf").textContent = "Memuat…";
  try {
    const r = await fetch("/api/pelamar" + (force ? "?t=" + Date.now() : ""));
    if (!r.ok) throw 0;
    const j = await r.json(); if (!j.rows || !j.rows.length) throw 0;
    pelamar.data = j; if (force) toast("Data pelamar diperbarui");
  } catch (e) { pelamar.data = PELAMAR_SNAPSHOT; if (force) toast("Tidak bisa ambil data terbaru, pakai data tersimpan"); }
  renderPelamar(); renderPelamarMini();
}
function rows() { return pelamar.data.rows.map(r => ({ ...r, rasio: r.rasio ?? (r.submit / r.kebutuhan), persenSubmit: r.persenSubmit ?? Math.round(r.submit / r.pelamar * 100), fav: isFav(r.instansi) })); }
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
/* Cocokkan nama instansi secara ketat (abaikan tanda baca, "RI", "Republik Indonesia"). */
const normI = s => norm(s).replace(/\b(republik indonesia|ri)\b/g, "").replace(/\s+/g, " ").trim();
function isFav(name) { const b = normI(P.instansi); return !!b && normI(name) === b; }
/* "8 Desember 2026 pukul 09.30 WIB" -> "Update terakhir 8 Des 2026, 09.30 WIB" */
function asOfText(a) {
  const m = String(a || "").match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:\D+(\d{1,2})[.:](\d{2}))?/);
  if (!m) return a ? "Update terakhir " + a : "–";
  const bi = BULAN_L.findIndex(b => b.toLowerCase().startsWith(m[2].toLowerCase().slice(0, 3)));
  return `Update terakhir ${+m[1]} ${bi >= 0 ? BULAN[bi] : m[2]} ${m[3]}${m[4] ? `, ${m[4].padStart(2, "0")}.${m[5]} WIB` : ""}`;
}
function renderPelamarMini() {
  const R = rows(), maxR = Math.max(...R.map(r => r.rasio));
  const mine = R.filter(r => r.fav).slice(0, 1), top = R.filter(r => !r.fav).sort((a, b) => b.submit - a.submit);
  const list = mine.length ? mine.concat(top.slice(0, 2)) : top.slice(0, 3);
  const note = !mine.length && P.instansi ? `<p class="pmnote">${esc(P.instansi)} belum tersedia</p>` : "";
  const col = c => c === "sk" ? "var(--red)" : c === "k" ? "var(--orange)" : c === "s" ? "var(--yellow)" : "var(--green)";
  $("pelamarMini").innerHTML = note + `<div class="pm">${list.map(r => { const [c, l] = statusOf(r.rasio); return `<div class="pmr ${r.fav ? "fav" : ""}"><div class="nm">${esc(r.instansi)}<small>${nf(r.submit)} submit · ${nf(r.kebutuhan)} kebutuhan · rasio ${r.rasio.toFixed(1).replace(".", ",")} : 1</small></div><span class="st ${c}">${l}</span><div class="bar"><i style="width:${Math.min(r.rasio / Math.max(maxR, 1) * 100, 100)}%;background:${col(c)}"></i></div></div>`; }).join("")}</div>`;
  $("pelamarFoot").textContent = asOfText(pelamar.data.asOf);
}
function renderPelamar() {
  const D = pelamar.data, R = rows(), { k, dir } = pelamar.sort;
  R.sort((a, b) => (typeof a[k] === "string" ? a[k].localeCompare(b[k]) : a[k] - b[k]) * dir);
  const tp = D.totalPelamar ?? R.reduce((s, r) => s + r.pelamar, 0), ts = D.totalSubmit ?? R.reduce((s, r) => s + r.submit, 0);
  $("pTot").textContent = nf(tp); $("pSub").textContent = nf(ts); $("pHold").textContent = nf(tp - ts);
  $("pSubPct").textContent = Math.round(ts / tp * 100) + "% pelamar sudah submit";
  $("pAsOf").textContent = asOfText(D.asOf);
  const cols = [["no", "#"], ["instansi", "Instansi"], ["kebutuhan", "Kebutuhan"], ["pelamar", "Pelamar"], ["submit", "Submit"], ["persenSubmit", "% Submit"], ["rasio", "Ketatnya"]];
  $("pTable").innerHTML = `<table><thead><tr>${cols.map(([c, l]) => `<th data-k="${c === "no" ? "rasio" : c}">${l}${k === c ? (dir < 0 ? " ↓" : " ↑") : ""}</th>`).join("")}</tr></thead><tbody>${R.map((r, i) => { const [c, l] = statusOf(r.rasio); return `<tr class="${r.fav ? "fav" : ""}"><td>${i + 1}</td><td>${esc(r.instansi)}</td><td>${nf(r.kebutuhan)}</td><td>${nf(r.pelamar)}</td><td>${nf(r.submit)}</td><td>${r.persenSubmit}%<span class="sbar"><i style="width:${r.persenSubmit}%"></i></span></td><td><span class="st ${c}">${l} ${r.rasio.toFixed(1).replace(".", ",")} : 1</span></td></tr>`; }).join("")}</tbody></table>`;
  $("pTable").querySelectorAll("th").forEach(th => th.onclick = () => { const nk = th.dataset.k; pelamar.sort = { k: nk, dir: pelamar.sort.k === nk ? -pelamar.sort.dir : (nk === "instansi" ? 1 : -1) }; renderPelamar(); });
}
$("pRefresh").onclick = () => loadPelamar(true);

/* ---------- belajar harian ---------- */
let qFilter = "Semua"; selDay = selDay || focusDay();
function refsFor(p) {
  const qz = quizFor(p.d), groups = new Set(qz.questions.map(q => q.group));
  if (/tryout/i.test(p.f)) groups.add("umum");
  const list = [...REFS.umum.slice(0, 1)];
  ["TIU", "TWK", "TKP"].forEach(g => { if (groups.has(g)) list.push(...REFS[g]); });
  if (/tryout/i.test(p.f)) list.push(...REFS.umum.slice(1));
  if (/figural/.test(p.f)) list.unshift(["Latihan soal figural", REFS.umum[1][1], "Soal figural (gambar) tidak bisa dibuat di sini. Latih lewat tryout yang ada soal gambarnya."]);
  const seen = new Set(); return list.filter(r => !seen.has(r[1] + r[0]) && seen.add(r[1] + r[0]));
}
function reviewQuestions(d) {
  const out = [];
  for (const p of PLAN) { if (p.d >= d) break; quizFor(p.d).questions.forEach(q => { const a = S.ans[q.id]; if (a != null && !isCorrect(q, a)) out.push({ ...q, id: "r:" + q.id, review: fmt(p.d) }); }); }
  return out.slice(-10);
}
function renderDayProg() {
  const p = byDate[selDay], ex = S.extra[selDay] || [], qs = dayQStats(selDay), el = $("dProg");
  const tasks = [];
  if (p.t !== "Istirahat") tasks.push(!!S.done[selDay]);
  if (bkMap()[selDay] != null) tasks.push(bkDone(selDay));
  ex.forEach(e => tasks.push(!!e.done));
  if (qs.n) tasks.push(qs.a >= qs.n);
  if (!tasks.length) { el.className = "dprog"; el.innerHTML = `<div class="plbl"><span>Hari istirahat, tidak ada target</span></div>`; return; }
  const dn = tasks.filter(Boolean).length, pct = Math.round(dn / tasks.length * 100), full = dn === tasks.length;
  el.className = "dprog" + (full ? " full" : "");
  el.innerHTML = `<div class="plbl"><span>${selDay === TODAY ? "Progres hari ini" : "Progres " + fmt(selDay)}</span><b>${full ? "Semua selesai ✓" : `${dn} dari ${tasks.length} selesai · ${pct}%`}</b></div><div class="pbar"><i style="width:${pct}%;background:var(--orange)"></i></div>`;
}
function renderHarian() {
  const p = byDate[selDay], i = IDX[selDay];
  $("dTitle").textContent = fmtL(selDay); $("dSub").textContent = `Hari ke-${i + 1} dari ${PLAN.length} · Fase ${p.p}${selDay === TODAY ? " · hari ini" : ""}`;
  $("dPrev").disabled = i === 0; $("dNext").disabled = i === PLAN.length - 1;
  $("dPrev").style.opacity = i === 0 ? .3 : 1; $("dNext").style.opacity = i === PLAN.length - 1 ? .3 : 1;
  const tIn = !!byDate[TODAY] && selDay !== TODAY;
  $("dTodayL").style.display = tIn && selDay > TODAY ? "" : "none"; $("dTodayR").style.display = tIn && selDay < TODAY ? "" : "none";
  const qst = dayQStats(selDay);
  if (selDay === TODAY) bkKeep(selDay);
  const ck = `<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>`;
  $("dMain").className = "task main-task" + (S.done[selDay] ? " on" : "");
  $("dMain").innerHTML = `<button class="cb ${S.done[selDay] ? "on" : ""}" id="mainCb" aria-label="Tandai selesai">${ck}</button><div class="tx"><span class="tag ${p.t}">${p.t}</span><span style="display:block">${esc(focusText(p))}</span><small>Kegiatan utama · ${S.min[selDay] ?? p.m} menit</small>${p.n ? `<small class="note">${esc(p.n)}</small>` : ""}${qst.n ? `<div class="bk qbx"><div class="bkh"><span class="bkico qi"><svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></span><div class="bkt"><b>Latihan soal harian</b><small>${mixText(qst)}</small></div><span class="qlinks"><a class="linkbtn dim" href="#tryout/riwayat">Riwayat ›</a><button class="linkbtn" id="goQuiz" type="button">Kerjakan ›</button></span></div><div class="qprog"><i></i></div><small class="qst"></small></div>` : ""}${bkHTML(selDay)}</div>`;
  bindBk($("dMain"), renderAll); updateQLine();
  if ($("goQuiz")) $("goQuiz").onclick = openQuiz;
  $("dMissed").innerHTML = selDay === TODAY ? missedHTML() : "";
  $("mainCb").onclick = () => { if (!S.done[selDay] && p.t === "Tryout") { S.done[selDay] = true; save(); renderAll(); openModal(selDay); } else toggle(selDay); };
  const ex = S.extra[selDay] || [];
  $("dExtras").innerHTML = ex.map((e, k) => `<div class="task tbox ${e.done ? "on" : ""}"><button class="cb ${e.done ? "on" : ""}" data-k="${k}" aria-label="Tandai selesai">${ck}</button><div class="tx"><span class="ename" data-edit="${k}" title="Klik untuk ubah">${esc(e.text)}</span><small><span class="tag Tambahan" style="padding:2px 8px">Tambahan</span>${e.min ? " · " + e.min + " menit" : ""}</small></div><button class="del" data-del="${k}" aria-label="Hapus">×</button></div>`).join("");
  $("dExtras").querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const e = S.extra[selDay][+b.dataset.k]; e.done = !e.done; save(); renderAll(); });
  $("dExtras").querySelectorAll("[data-edit]").forEach(b => b.onclick = () => openAct(+b.dataset.edit));
  $("dExtras").querySelectorAll("[data-del]").forEach(b => b.onclick = () => { S.extra[selDay].splice(+b.dataset.del, 1); if (!S.extra[selDay].length) delete S.extra[selDay]; save(); renderAll(); toast("Kegiatan dihapus"); });
  const r = $("minRange"), v = S.min[selDay] ?? p.m; r.value = v; $("minLbl").textContent = v + " mnt";
  r.oninput = () => { $("minLbl").textContent = r.value + " mnt"; };
  r.onchange = () => { S.min[selDay] = +r.value; save(); renderAll(); };
  const groups = new Set(dayQs(selDay).map(q => q.group)), mine = (S.myrefs || []).filter(r => r.sec && groups.has(r.sec));
  $("dRefs").innerHTML = (mine.length ? `<span class="rlbl">Referensimu</span>${mine.map(r => myRefHTML(r, false)).join("")}<span class="rlbl">Rekomendasi</span>` : "") + refsFor(p).map(([t, u, d]) => `<a class="ref" href="${esc(u)}" target="_blank" rel="noopener"><span class="ri"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg></span><span><b>${esc(t)}</b><span>${esc(d)}</span><span class="host">${esc(new URL(u).hostname)}</span></span></a>`).join("");
  bindMyRefs($("dRefs"));
  renderDayProg();
  if (qDay !== selDay) { qDay = selDay; qPage = 0; }
  renderQuiz(p);
}
let qPage = 0, qDay = null;
const perPage = () => window.innerWidth <= 720 ? 1 : 2;
function updateQLine() { const b = document.querySelector("#dMain .qbx"); if (!b) return; const s = dayQStats(selDay), full = s.n && s.a >= s.n; b.classList.toggle("on", !!full); b.querySelector(".qprog i").style.width = (s.n ? s.a / s.n * 100 : 0) + "%"; b.querySelector(".qst").innerHTML = full ? `<b>${s.c}/${s.n}</b> benar · selesai` : `${s.a}/${s.n} dijawab${s.a ? ` · ${s.c} benar` : ""}`; }
/* Kartu soal latihan, dipakai di Belajar Harian dan tab Riwayat. */
function qCard(q, no, date) {
  const v = S.ans[q.id], done = v != null, L = "ABCDE";
  return `<div class="q" data-id="${esc(q.id)}"><div class="qh"><span class="tag ${q.group === "TKP" ? "Tryout" : q.group === "TWK" ? "Istirahat" : "Belajar"}">${q.group} · ${esc(q.topicLabel)}</span><span class="lv ${q.level}">${q.level}</span>${q.review ? `<span class="lv sulit">ulang · ${q.review}</span>` : ""}<span class="qn">${date ? fmt(date) + " · " : ""}No. ${no}</span></div>
      <p class="qt">${esc(q.q)}</p><div class="opts">${q.options.map((o, k) => {
        let cls = ""; if (done) { if (q.points) cls = q.points[k] === 5 ? "right" : k === v ? "wrong" : ""; else cls = k === q.answer ? "right" : k === v ? "wrong" : ""; }
        return `<button class="opt ${cls}" data-k="${k}" ${done ? "disabled" : ""}><span class="ol">${L[k]}</span><span>${esc(o)}</span>${done && q.points ? `<span class="pt">${q.points[k]} poin</span>` : ""}</button>`;
      }).join("")}</div>${done ? `<div class="exp"><b>${isCorrect(q, v) ? (q.points ? "Nilai maksimal (5)." : "Benar!") : q.points ? `Kamu dapat ${q.points[v]} poin.` : "Belum tepat."}</b> ${esc(q.exp)}</div>` : ""}</div>`;
}
function renderQuiz(p) {
  const qz = quizFor(p.d), qs = dayQs(p.d), review = qs.filter(q => q.review);
  let a = 0, c = 0; qs.forEach(q => { const v = S.ans[q.id]; if (v != null) { a++; if (isCorrect(q, v)) c++; } });
  const n = qs.length, w = x => n ? x / n * 100 : 0;
  const bar = `<i style="width:${w(c)}%;background:var(--green)"></i><i style="width:${w(a - c)}%;background:var(--red)"></i>`;
  $("qmBar").innerHTML = $("qMiniBar").innerHTML = bar;
  $("qmCnt").textContent = `${a}/${n} dijawab`;
  $("qMiniT").innerHTML = `${a}/${n}<span class="qmx"> dijawab</span>`;
  qAns = a; qDone = n > 0 && a === n;
  $("qmSub").textContent = `${fmtL(p.d).replace(/ \d{4}$/, "")} · ${n} soal${review.length ? ` · +${review.length} soal ulang` : ""}`;
  if (qDone && swStart) swStop(); updateSW();
  $("qOpen").disabled = !n; $("qOpen").textContent = qDone ? "Lihat hasil" : "Kerjakan soal";
  $("qCardSub").textContent = n ? "Kerjakan latihan ini setiap hari sebagai pemanasan" : "Tidak ada latihan untuk hari ini";
  const tabs = ["Semua", "TIU", "TWK", "TKP", "Belum dijawab", "Salah"];
  $("qFilter").innerHTML = n ? tabs.map(t => `<button class="${qFilter === t ? "on" : ""}">${t}</button>`).join("") : "";
  $("qFilter").querySelectorAll("button").forEach(b => b.onclick = () => { qFilter = b.textContent; qPage = 0; renderQuiz(p); });
  const vis = qs.filter(q => { const v = S.ans[q.id]; return qFilter === "Semua" || q.group === qFilter || (qFilter === "Belum dijawab" && v == null) || (qFilter === "Salah" && v != null && !isCorrect(q, v)); });
  const pp = perPage(), pages = Math.max(1, Math.ceil(vis.length / pp));
  qPage = Math.min(qPage, pages - 1);
  const page = vis.slice(qPage * pp, qPage * pp + pp);
  $("quiz").innerHTML = (page.length ? `<div class="quiz${pp === 1 ? " one" : ""}">${page.map(q => {
    return qCard(q, qs.indexOf(q) + 1);
  }).join("")}</div>
  <div class="qnav"><button class="pill" id="qPrev" ${qPage === 0 ? "disabled" : ""}>‹ Sebelumnya</button><span>Soal ${qPage * pp + 1}${page.length > 1 ? "–" + (qPage * pp + page.length) : ""} dari ${vis.length}</span><button class="pill" id="qNext" ${qPage >= pages - 1 ? "disabled" : ""}>Berikutnya ›</button></div>`
    : `<div class="empty"><div><b>${n ? "Tidak ada soal di filter ini" : "Tidak ada latihan untuk hari ini"}</b><span class="sub">${n ? "Coba filter lain." : "Istirahat juga bagian dari strategi."}</span></div></div>`)
    + (a ? `<button class="btn qreset" id="qReset">Ulangi latihan hari ini</button>` : "");
  $("quiz").querySelectorAll(".q").forEach(el => el.querySelectorAll(".opt:not([disabled])").forEach(b => b.onclick = () => { S.ans[el.dataset.id] = +b.dataset.k; save(); renderQuiz(p); renderDayProg(); updateQLine(); }));
  const go = d => { qPage += d; renderQuiz(p); document.querySelector("#qModal .mbox").scrollTo({ top: 0, behavior: "smooth" }); };
  if ($("qPrev")) { $("qPrev").onclick = () => go(-1); $("qNext").onclick = () => go(1); }
  if ($("qReset")) $("qReset").onclick = async () => { if (!await ask({ title: "Ulangi latihan hari ini?", body: "Semua jawaban latihan di tanggal ini akan dihapus supaya bisa dikerjakan dari awal.", ok: "Ulangi" })) return; qs.forEach(q => delete S.ans[q.id]); if (swStart) { clearInterval(swTick); swStart = 0; } delete S.qt[p.d]; qPage = 0; save(); renderAll(); toast("Jawaban dihapus, silakan mulai lagi"); };
}
$("dTodayL").onclick = $("dTodayR").onclick = () => openDay(TODAY);
$("dPrev").onclick = () => { const i = IDX[selDay]; if (i > 0) openDay(PLAN[i - 1].d); };
$("dNext").onclick = () => { const i = IDX[selDay]; if (i < PLAN.length - 1) openDay(PLAN[i + 1].d); };

/* Pop-up latihan soal + stopwatch (detik per tanggal disimpan di S.qt) */
let qAns = 0, qDone = false, swDay = null, swStart = 0, swPaused = false, swTick = null;
const QM = $("qModal");
const swSec = () => (S.qt[swStart ? swDay : selDay] || 0) + (swStart ? (Date.now() - swStart) / 1000 : 0);
const mmss = x => { x = Math.floor(x); const h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), s = x % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(s).padStart(2, "0"); };
const IC_PAUSE = '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="3.6" height="14" rx="1"/><rect x="13.9" y="5" width="3.6" height="14" rx="1"/></svg>', IC_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a.8.8 0 0 0 1.2.7l10.4-6.5a.8.8 0 0 0 0-1.4L9.2 4.8A.8.8 0 0 0 8 5.5z"/></svg>';
function updateSW() {
  if (!$("qT")) return; const t = swSec();
  $("qT").textContent = mmss(t); $("qSw").classList.toggle("paused", !swStart); $("qSw").classList.toggle("done", qDone);
  $("qSw").title = qDone ? "Waktu mengerjakan (selesai)" : "Waktu mengerjakan hari ini";
  $("qPP").hidden = qDone; $("qPP").innerHTML = swStart ? IC_PAUSE : IC_PLAY; $("qPP").setAttribute("aria-label", swStart ? "Jeda" : "Lanjutkan");
}
function swCommit() { if (!swStart || !swDay) return; S.qt[swDay] = Math.round((S.qt[swDay] || 0) + (Date.now() - swStart) / 1000); swStart = Date.now(); save(); }
function swRun() { if (swStart || qDone || swPaused || !QM.classList.contains("open") || document.hidden) return; swDay = selDay; swStart = Date.now(); clearInterval(swTick); swTick = setInterval(() => { updateSW(); if (Date.now() - swStart > 15000) swCommit(); }, 1000); updateSW(); }
function swStop() { swCommit(); swStart = 0; clearInterval(swTick); updateSW(); }
function openQuiz() { if (!dayQs(selDay).length) return; swPaused = false; QM.classList.add("open"); document.querySelector("#qModal .mbox").scrollTop = 0; swRun(); }
function closeQuiz() { if (!QM.classList.contains("open")) return; swStop(); QM.classList.remove("open"); }
$("qOpen").onclick = openQuiz; $("qClose").onclick = closeQuiz;
QM.onclick = e => { if (e.target === QM) closeQuiz(); };
$("qPP").onclick = () => { if (swStart) { swPaused = true; swStop(); } else { swPaused = false; swRun(); } };
document.addEventListener("visibilitychange", () => { if (document.hidden) swStop(); else swRun(); });
window.addEventListener("pagehide", swCommit);
document.addEventListener("keydown", e => { if (e.key === "Escape") closeQuiz(); });

/* Pop-up tambah / ubah kegiatan */
let actIdx = null;
const AM = $("actModal");
function openAct(k = null) {
  actIdx = k; const e = k != null ? S.extra[selDay][k] : null;
  $("actTitle").textContent = e ? "Ubah kegiatan" : "Tambah kegiatan";
  $("actSub").textContent = fmtL(selDay);
  $("actText").value = e ? e.text : ""; $("actMin").value = e && e.min ? e.min : ""; $("actErr").textContent = "";
  AM.classList.add("open"); setTimeout(() => $("actText").focus(), 50);
}
$("btnAdd").onclick = () => openAct(null);
$("actCancel").onclick = () => AM.classList.remove("open");
AM.onclick = e => { if (e.target === AM) AM.classList.remove("open"); };
$("actForm").onsubmit = e => {
  e.preventDefault(); const t = $("actText").value.trim();
  if (!t) { $("actErr").textContent = "Isi nama kegiatan dulu."; return; }
  const min = Math.min(+$("actMin").value || 0, 600);
  if (actIdx != null) Object.assign(S.extra[selDay][actIdx], { text: t, min });
  else (S.extra[selDay] = S.extra[selDay] || []).push({ text: t, min, done: false });
  AM.classList.remove("open"); save(); renderAll(); toast(actIdx != null ? "Kegiatan diubah" : "Kegiatan ditambahkan");
};

/* ---------- jadwal ---------- */
let wkOff = 0, filter = "all";
function renderWeek() {
  const f = parse(focusDay()), mon = new Date(f); mon.setDate(f.getDate() - ((f.getDay() + 6) % 7) + 7 * wkOff);
  let h = "";
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon); d.setDate(mon.getDate() + i); const s = iso(d), p = byDate[s], ex = (S.extra[s] || []).length;
    h += `<div class="wd ${s === TODAY ? "today" : ""}" data-d="${p ? s : ""}"><div class="n"><b>${d.getDate()}</b><span>${HARI[d.getDay()]}</span></div>${p ? `<span class="tag ${p.t}" style="align-self:flex-start">${p.t}</span><p>${esc(focusText(p))}</p><span class="chk">${S.done[s] ? "✓ Selesai" : ""}${ex ? ` · +${ex} kegiatan` : ""}</span>` : "<p>–</p>"}</div>`;
  }
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  $("wkLabel").textContent = `${mon.getDate()} ${BULAN[mon.getMonth()]} – ${sun.getDate()} ${BULAN[sun.getMonth()]}`;
  $("week").innerHTML = h; $("week").querySelectorAll(".wd").forEach(x => { if (x.dataset.d) x.onclick = () => openDay(x.dataset.d); });
}
$("wkPrev").onclick = () => { wkOff--; renderWeek(); };
$("wkNext").onclick = () => { wkOff++; renderWeek(); };
/* Kalender sebulan dalam popup, dibuka dari ikon kalender di kartu Minggu Ini. */
let calMon = null;
const BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const calShort = p => p.t === "Belajar" ? ((p.f.match(/TIU|TWK|TKP/) || [""])[0] || "Bljr") : p.t === "Tryout" ? "TO" : p.t === "Istirahat" ? "Libur" : "Ops";
function renderMonth() {
  const first = new Date(calMon), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const skd = P.skdDate; let h = "";
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (i === 35 && d.getMonth() !== calMon.getMonth()) break;
    const s = iso(d), p = byDate[s], out = d.getMonth() !== calMon.getMonth(), isSkd = s === skd;
    const st = S.done[s] ? `<span class="mst">${FIRE("#ff5a2c")}</span>` : p && s < TODAY && wajib(p) ? `<span class="mst miss"></span>` : "";
    h += `<div class="wd md ${s === TODAY ? "today" : ""} ${out ? "out" : ""} ${p || isSkd ? "" : "empty"}" data-d="${p ? s : ""}"><div class="n"><b>${d.getDate()}</b>${st}</div>${isSkd ? `<span class="tag skd">SKD</span>` : p ? `<span class="tag ${p.t}"><span class="cfull">${p.t}</span><span class="cshort">${calShort(p)}</span></span><p>${esc(p.t === "Istirahat" ? "Libur belajar" : focusText(p))}</p>` : ""}</div>`;
  }
  $("calLabel").textContent = (innerWidth <= 720 ? BULAN[calMon.getMonth()] : BULAN_PANJANG[calMon.getMonth()]) + " " + calMon.getFullYear();
  $("calGrid").innerHTML = h;
  $("calGrid").querySelectorAll(".wd").forEach(x => { if (x.dataset.d) x.onclick = () => { $("calModal").classList.remove("open"); openDay(x.dataset.d); }; });
}
$("wkCal").onclick = () => { const f = parse(focusDay()); calMon = new Date(f.getFullYear(), f.getMonth(), 1); renderMonth(); $("calModal").classList.add("open"); };
$("calPrev").onclick = () => { calMon = new Date(calMon.getFullYear(), calMon.getMonth() - 1, 1); renderMonth(); };
$("calNext").onclick = () => { calMon = new Date(calMon.getFullYear(), calMon.getMonth() + 1, 1); renderMonth(); };
$("calClose").onclick = () => $("calModal").classList.remove("open");
$("calModal").onclick = e => { if (e.target === $("calModal")) $("calModal").classList.remove("open"); };
document.addEventListener("keydown", e => { if (e.key === "Escape") $("calModal").classList.remove("open"); });
document.querySelectorAll("#filters button").forEach(b => b.onclick = () => { filter = b.dataset.f; document.querySelectorAll("#filters button").forEach(x => x.classList.toggle("on", x === b)); renderPlan(); });
function renderPlan() {
  const names = { "1 Fondasi": "Fase 1 · Fondasi", "2 Penguatan": "Fase 2 · Penguatan", "3 Simulasi": "Fase 3 · Simulasi intens", "4 Pemantapan": "Fase 4 · Pemantapan" }, groups = {};
  PLAN.forEach(p => { if (filter === "todo" && (S.done[p.d] || !wajib(p))) return; if (filter === "Tryout" && p.t !== "Tryout") return; (groups[p.p] = groups[p.p] || []).push(p); });
  let h = "";
  for (const g in groups) {
    h += `<div class="phase"><h3>${names[g] || g}</h3>` + groups[g].map(p => {
      const tr = S.tryouts.find(t => t.date === p.d), ex = S.extra[p.d] || [], qs = quizStats(p.d);
      return `<div class="pr ${p.d === TODAY ? "is-today" : ""}"><button class="cb ${S.done[p.d] ? "on" : ""}" data-d="${p.d}"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></button>
        <span class="date" data-o="${p.d}"><b>${fmt(p.d)}</b>${HARI[parse(p.d).getDay()]} · <span class="tag ${p.t}" style="padding:2px 8px">${p.t}</span></span>
        <span class="f" data-o="${p.d}">${esc(p.f)}${p.n ? `<span class="note">${esc(p.n)}</span>` : ""}${ex.map(e => `<span class="ex">${e.done ? "✓" : "+"} ${esc(e.text)}</span>`).join("")}</span>
        <span class="meta">${qs.n ? `${qs.a}/${qs.n} soal` : ""}${p.t === "Tryout" ? `<button class="mini" data-t="${p.d}">${tr ? "Skor " + total(tr) : "+ Skor"}</button>` : `<span>${S.min[p.d] ?? p.m} mnt</span>`}</span></div>`;
    }).join("") + `</div>`;
  }
  const el = $("plan"); el.innerHTML = h || `<p class="sub" style="margin-top:20px">Semua sesi sudah selesai. Keren!</p>`;
  el.querySelectorAll(".cb").forEach(b => b.onclick = () => toggle(b.dataset.d));
  el.querySelectorAll("[data-o]").forEach(b => b.onclick = () => openDay(b.dataset.o));
  el.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { const i = S.tryouts.findIndex(t => t.date === b.dataset.t); openModal(b.dataset.t, i >= 0 ? i : null); });
}

/* ---------- latihan booklet (bank soal PDF milik pengguna, hanya metadata) ---------- */
const BKD = window.SKDBank || { files: [], units: [] };
const BK_LBL = { aritmatika: "Aritmetika & soal cerita", deret: "Deret angka & huruf", silogisme: "Silogisme", analitis: "Logika analitis", verbal: "Sinonim & antonim", analogi: "Analogi", bacaan: "Pemahaman bacaan", figural: "Figural", tiu: "TIU campuran", pancasila: "Pancasila", uud: "UUD 1945", amandemen: "Tata negara & lembaga", sejarah: "Sejarah & NKRI", bhinneka: "Bela negara & nasionalisme", bahasa: "Bahasa Indonesia", kebijakan: "Kebijakan pemerintah", twk: "TWK campuran", tkp: "TKP" };
const BK_ORDER = { TIU: ["aritmatika", "deret", "silogisme", "analitis", "verbal", "analogi", "bacaan", "figural", "tiu"], TWK: ["pancasila", "uud", "amandemen", "sejarah", "bhinneka", "bahasa", "kebijakan", "twk"], TKP: ["tkp"] };
const QZ2BK = { persen: "aritmatika", pecahan: "aritmatika", perbandingan: "aritmatika", pekerjaan: "aritmatika", kecepatan: "aritmatika", untungrugi: "aritmatika", rataRata: "aritmatika", umur: "aritmatika", bunga: "aritmatika", deret: "deret", verbal: "verbal", analogi: "analogi", silogisme: "silogisme", analitis: "analitis", pancasila: "pancasila", uud: "uud", amandemen: "amandemen", sejarah: "sejarah", bhinneka: "bhinneka", kasus: "twk" };
const LBL2Q = Object.fromEntries(Object.entries(SKDQuiz.LABEL).map(([k, v]) => [v, k]));
const secOfKey = k => BK_ORDER.TIU.includes(k) ? "TIU" : BK_ORDER.TWK.includes(k) ? "TWK" : "TKP";
const IC_BOOK = `<svg viewBox="0 0 24 24"><path d="M4 19.5V5a2 2 0 0 1 2-2h12v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H18"/><path d="M8 7h6M8 11h4"/></svg>`;
const since = n => iso(new Date(parse(TODAY).getTime() - n * 864e5));
function bkUnit(i) { const u = BKD.units[i]; if (i == null || !u) return null; const f = BKD.files[u[1]]; return { i, id: bkId(i), s: u[0], f: f.f, a: u[2], b: u[3], n: u[4], t: u[5], qa: u[6] || 0, qb: u[7] || 0, kt: u[8] || "", est: !!u[9] }; }
/* Unit disimpan dengan id "file#halaman" supaya tetap cocok walau peta booklet diperbarui. */
const bkId = i => { const u = BKD.units[i]; return u ? BKD.files[u[1]].f + "#" + u[2] : null; };
const BK_IDX = {}; BKD.units.forEach((u, i) => { BK_IDX[bkId(i)] = i; });
function bkIdxOf(x) {
  if (!x) return null;
  if (x.k != null) return BK_IDX[x.k] ?? null;
  if (typeof x.u === "number" && BKD.legacy && BKD.legacy[x.u]) {
    const [f, a] = BKD.legacy[x.u], i = BKD.units.findIndex(u => BKD.files[u[1]].f === f && u[2] <= a && a <= u[3]);
    return i >= 0 ? i : BKD.units.findIndex(u => BKD.files[u[1]].f === f);
  }
  return null;
}
/* Pindahkan catatan booklet lama (indeks angka) ke id baru. Skor tetap tersimpan walau unitnya tidak ditemukan. */
function bkMigrate() {
  let ch = false;
  Object.entries(S.bk || {}).forEach(([d, x]) => {
    if (!x || x.k != null || x.u == null) return;
    const i = bkIdxOf(x); x.k = i != null && i >= 0 ? bkId(i) : null; delete x.u; ch = true;
    if (x.k == null && !(x.r && x.r.length)) delete S.bk[d];
  });
  return ch;
}
const BK_FOLDER = "https://drive.google.com/drive/folders/1gAbl4vxWP8E1P_48JNvBlKQJ9mVoKKwh";
const bkLink = () => BK_FOLDER;

/* Semua hasil latihan (soal dashboard + skor booklet) dalam satu format: c = nilai benar, w = jumlah soal. */
function practiceRecs() {
  if (RECC) return RECC;
  const out = [];
  for (const p of PLAN) {
    if (p.d > TODAY) break;
    dayQs(p.d).forEach(q => { const v = S.ans[q.id]; if (v == null) return; out.push({ d: p.d, s: q.group, k: q.group === "TKP" ? "tkp" : QZ2BK[LBL2Q[q.topicLabel]] || q.group.toLowerCase(), c: q.points ? (q.points[v] || 0) / 5 : v === q.answer ? 1 : 0, w: 1 }); });
  }
  Object.entries(S.bk || {}).forEach(([d, x]) => (x && x.r || []).forEach(r => { if (!(r.n > 0)) return; const s = secOfKey(r.t); out.push({ d, s, k: r.t, c: s === "TKP" ? Math.min(r.b / 5, r.n) : Math.min(r.b, r.n), w: r.n, bk: 1 }); }));
  return RECC = out;
}
function agg(recs, keyFn) { const m = {}; recs.forEach(r => { const k = keyFn(r); if (k == null) return; const a = m[k] || (m[k] = { c: 0, w: 0, days: new Set() }); a.c += r.c; a.w += r.w; a.days.add(r.d); }); return m; }
/* Sub-materi prioritas: akurasi terendah 30 hari terakhir, minimal 10 soal. Bagian terlemah (fokus) sedikit didahulukan. */
function prioList() {
  const m = agg(practiceRecs().filter(r => r.d >= since(30)), r => r.k), adj = x => x.acc - (x.s === WEAK ? .03 : 0);
  return Object.entries(m).filter(([, a]) => a.w >= 10).map(([k, a]) => ({ k, s: secOfKey(k), acc: a.c / a.w, w: Math.round(a.w), wrong: Math.round(a.w - a.c), days: a.days.size })).sort((a, b) => adj(a) - adj(b) || b.w - a.w);
}
/* Booklet yang cocok dengan sesi utama. Hanya di hari Belajar; hari buku kesalahan memakai sub-materi prioritas. */
function bkWant(p, rank) {
  if (!p || p.t !== "Belajar") return null;
  const f = p.f, review = /Buku kesalahan/.test(f);
  const sec = /TIU/.test(f) ? "TIU" : /TWK/.test(f) ? "TWK" : /TKP/.test(f) ? "TKP" : WEAK;
  let keys = [];
  if (!review) {
    if (sec === "TIU") { if (/pecahan|persen|soal cerita|kecepatan|untung/.test(f)) keys.push("aritmatika"); if (/deret/.test(f)) keys.push("deret"); if (/perbandingan/.test(f) && !keys.includes("aritmatika")) keys.push("aritmatika"); if (/silogisme/.test(f)) keys.push("silogisme"); if (/analitis/.test(f)) keys.push("analitis"); if (/verbal|sinonim/.test(f)) keys.push("verbal", "analogi", "bacaan"); if (/campuran/.test(f)) keys.push("tiu", "figural", "bacaan"); }
    else if (sec === "TWK") { if (/Pancasila/.test(f)) keys.push("pancasila"); if (/UUD/.test(f) && !/amandemen/.test(f)) keys.push("uud"); if (/amandemen|lembaga/.test(f)) keys.push("amandemen", "kebijakan"); if (/sejarah|NKRI/.test(f)) keys.push("sejarah"); if (/Bhinneka|bela negara|integritas/.test(f)) keys.push("bhinneka", "bahasa", "twk"); }
    else keys.push("tkp");
  }
  const r = rank || {}, order = (a, b) => (r[a] ?? 99) - (r[b] ?? 99);
  keys = keys.length ? keys.sort(order) : BK_ORDER[sec].slice().sort(order);
  return { sec, keys };
}
function bkPick(w, used) {
  for (const k of w.keys) { const i = BKD.units.findIndex((u, j) => u[0] === w.sec && u[5] === k && !used.has(j)); if (i >= 0) return i; }
  const i = BKD.units.findIndex((u, j) => u[0] === w.sec && !used.has(j)); return i >= 0 ? i : null;
}
/* Pembagian booklet ke tanggal. Booklet yang sudah tersimpan (dibuka/diberi skor) tidak berubah. */
function bkMap() {
  if (BKC) return BKC;
  const bk = S.bk || {}, used = new Set(), map = {};
  Object.values(bk).forEach(x => { const i = bkIdxOf(x); if (i != null) used.add(i); });
  const rank = Object.fromEntries(prioList().map((x, i) => [x.k, i]));
  for (const p of PLAN) {
    const s = bk[p.d];
    const si = bkIdxOf(s); if (si != null) { map[p.d] = si; continue; }
    const w = bkWant(p, rank); if (!w) continue;
    const u = bkPick(w, used); if (u != null) { used.add(u); map[p.d] = u; }
  }
  return BKC = map;
}
function bkKeep(d) { const u = bkMap()[d]; if (u == null || (S.bk && S.bk[d])) return; S.bk = S.bk || {}; S.bk[d] = { k: bkId(u), at: Date.now() }; save(); }
const bkEdit = new Set();
function bkResText(u, r) {
  if (u.s === "TKP") { const n = r.reduce((a, x) => a + x.n, 0), b = r.reduce((a, x) => a + x.b, 0); return `<b>${b}</b> poin dari ${n} soal · ${Math.round(b / (n * 5) * 100)}%`; }
  const n = r.reduce((a, x) => a + x.n, 0), b = r.reduce((a, x) => a + x.b, 0);
  return `<b>${b}/${n}</b> benar · ${Math.round(b / n * 100)}%` + (r.length > 1 ? ` <span class="bkparts">${r.map(x => `${esc(BK_LBL[x.t] || x.t)} ${x.b}/${x.n}`).join(" · ")}</span>` : "");
}
function bkRowHTML(u, r) {
  const opts = BK_ORDER[u.s].map(k => `<option value="${k}" ${k === r.t ? "selected" : ""}>${BK_LBL[k]}</option>`).join("");
  return u.s === "TKP"
    ? `<div class="bkrow"><input type="hidden" value="tkp" data-f="t"><input type="number" min="0" inputmode="numeric" placeholder="0" value="${r.b ?? ""}" data-f="b"><span>poin dari</span><input type="number" min="1" inputmode="numeric" placeholder="0" value="${r.n || ""}" data-f="n"><span>soal</span></div>`
    : `<div class="bkrow"><select data-f="t" aria-label="Sub-materi">${opts}</select><input type="number" min="0" inputmode="numeric" placeholder="0" value="${r.b ?? ""}" data-f="b"><span>benar dari</span><input type="number" min="1" inputmode="numeric" placeholder="0" value="${r.n || ""}" data-f="n"><span>soal</span><button type="button" class="bkdel" aria-label="Hapus baris">×</button></div>`;
}
function bkHTML(d) {
  const ui = bkMap()[d]; if (ui == null) return "";
  const u = bkUnit(ui), x = (S.bk || {})[d] || {}, saved = x.r && x.r.length && !bkEdit.has(d), link = bkLink();
  const meta = `${esc(u.f.replace(/\.pdf$/i, ""))} · hal. ${u.a}${u.b > u.a ? "–" + u.b : ""}${u.qa ? ` · ${u.est ? "kira-kira " : ""}no. ${u.qa}${u.qb > u.qa ? "–" + u.qb : ""}` : ""}${u.n ? ` · ${u.n} soal` : ""}${u.kt ? ` · ${esc(u.kt)}` : ""}`;
  const rows = x.r && x.r.length ? x.r : [{ t: u.t, b: null, n: u.n || null }];
  return `<div class="bk ${saved ? "on" : ""}" data-d="${d}">
    <div class="bkh"><span class="bkico">${IC_BOOK}</span><div class="bkt"><b>Latihan booklet · ${esc(BK_LBL[u.t] || u.t)}</b><small>${meta}</small></div>
    <a class="linkbtn" href="${esc(link)}" target="_blank" rel="noopener">Buka PDF ›</a></div>
    ${saved ? `<div class="bkres"><span>${bkResText(u, x.r)}</span><button type="button" class="linkbtn" data-bk="edit">Ubah skor</button></div>`
    : `<div class="bkform"><div class="bkrows">${rows.map(r => bkRowHTML(u, r)).join("")}</div><p class="bkhint">${u.s === "TKP" ? `Tiap pilihan jawaban TKP bernilai 1–5 poin. Cocokkan jawabanmu dengan kunci${u.k ? ` di hal. ${u.k[0]}` : ""}, lalu jumlahkan poinnya${u.n ? ` (maksimal ${u.n * 5} untuk ${u.n} soal)` : " (maksimal 5 × jumlah soal)"}.` : `Cocokkan dengan kunci${u.k ? ` di hal. ${u.k[0]}` : ""}, lalu isi jumlah jawaban yang benar.`}</p><div class="bkerr"></div>
      <div class="bkact">${u.s !== "TKP" ? `<button type="button" class="linkbtn" data-bk="split">+ Pecah per sub-materi</button>` : ""}<button type="button" class="linkbtn dim" data-bk="swap">Ganti booklet</button><button type="button" class="btn sm primary" data-bk="save">Simpan skor</button></div></div>`}
  </div>`;
}
function bindBk(root, after) {
  root.querySelectorAll(".bk").forEach(el => {
    const d = el.dataset.d, u = bkUnit(bkMap()[d]); if (!u) return;
    const btn = k => el.querySelector(`[data-bk=${k}]`);
    el.querySelectorAll(".bkdel").forEach(b => b.onclick = () => { if (el.querySelectorAll(".bkrow").length > 1) b.parentElement.remove(); });
    if (btn("edit")) btn("edit").onclick = () => { bkEdit.add(d); after(); };
    if (btn("split")) btn("split").onclick = () => { const used = [...el.querySelectorAll("select")].map(s => s.value), t = BK_ORDER[u.s].find(k => !used.includes(k)) || u.t; el.querySelector(".bkrows").insertAdjacentHTML("beforeend", bkRowHTML(u, { t })); bindBk(root, after); };
    if (btn("swap")) btn("swap").onclick = () => {
      const used = new Set(Object.values(bkMap())), w = bkWant(byDate[d]) || { sec: u.s, keys: BK_ORDER[u.s] };
      const n = bkPick({ sec: u.s, keys: w.keys }, used);
      if (n == null) return toast("Semua booklet bagian ini sudah terjadwal");
      S.bk = S.bk || {}; S.bk[d] = { k: bkId(n), at: Date.now() }; bkEdit.delete(d); save(); after(); toast("Booklet diganti");
    };
    if (btn("save")) btn("save").onclick = () => {
      const rows = [...el.querySelectorAll(".bkrow")].map(r => ({ t: r.querySelector("[data-f=t]").value, b: r.querySelector("[data-f=b]").value, n: r.querySelector("[data-f=n]").value })), err = el.querySelector(".bkerr");
      for (const r of rows) {
        if (r.n === "" || r.b === "") { err.textContent = u.s === "TKP" ? "Isi poin dan jumlah soal dulu." : "Isi jumlah benar dan jumlah soal dulu."; return; }
        r.b = Math.round(+r.b); r.n = Math.round(+r.n);
        if (!(r.n > 0) || r.b < 0) { err.textContent = "Angkanya belum valid."; return; }
        if (u.s === "TKP" ? r.b > r.n * 5 : r.b > r.n) { err.textContent = u.s === "TKP" ? `Poin maksimal ${r.n * 5} untuk ${r.n} soal.` : "Jumlah benar tidak boleh lebih dari jumlah soal."; return; }
      }
      S.bk = S.bk || {}; S.bk[d] = { k: u.id, r: rows, at: Date.now() }; bkEdit.delete(d); save(); after(); toast("Skor booklet tersimpan ✓");
    };
    el.querySelectorAll("input").forEach(i => i.oninput = () => { el.querySelector(".bkerr").textContent = ""; });
  });
}
const bkDone = d => { const x = S.bk && S.bk[d]; return !!(x && x.r && x.r.length); };

/* ---------- streak ---------- */
function weekKey(d) { const x = parse(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x); }
/* +1 tiap hari yang ditandai selesai. Hari istirahat/opsional yang kosong tidak memutus. 1 nyawa cadangan per minggu untuk sesi wajib yang terlewat. Hari ini belum dihitung sampai ditandai. */
function streakInfo() {
  let cur = 0, best = 0, wk = null, life = false;
  for (const p of PLAN) {
    if (p.d > TODAY) break;
    const k = weekKey(p.d); if (k !== wk) { wk = k; life = false; }
    if (S.done[p.d]) { cur++; best = Math.max(best, cur); }
    else if (p.d === TODAY || !wajib(p)) continue;
    else if (!life) life = true;
    else cur = 0;
  }
  return { cur, best, lifeUsed: wk === weekKey(TODAY) && life };
}
const FIRE = c => `<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" fill="${c}" stroke="none"/></svg>`;
/* Tukar hari istirahat: S.rs = { tanggalIstirahat: tanggalTukar | "" } (kosong = sesi dilewati) */
function hariL(d) { return HARI_L[parse(d).getDay()]; }
function applyRest() {
  if (!S.rs) S.rs = {};
  const last = PLAN.length ? PLAN[PLAN.length - 1].d : "";
  Object.keys(S.rs).sort().forEach(r => {
    const a = byDate[r], o = S.rs[r];
    if (!a || r === last || a.t === "Tryout" || a.t === "Istirahat" || a.sw) return;
    if (o) {
      const b = byDate[o];
      if (!b || o === last || b.t !== "Istirahat" || b.rs !== undefined || b.sw || weekKey(o) !== weekKey(r)) return;
      ["f", "t", "m", "n"].forEach(k => { const x = a[k]; a[k] = b[k]; b[k] = x; });
      a.f = `Istirahat · ditukar dengan ${hariL(o)}`; a.n = null; b.n = b.n || `Pindahan dari ${hariL(r)}`;
      a.rs = o; b.sw = r;
    } else { a.f = "Istirahat (pilihan sendiri)"; a.t = "Istirahat"; a.m = 0; a.n = null; a.rs = ""; }
  });
}
let rmAct = null;
function restDialog(d) {
  const p = byDate[d], last = PLAN.length ? PLAN[PLAN.length - 1].d : "";
  if (!p || d < TODAY || S.done[d]) return;
  const show = (t, msg, opts, ok, act) => {
    $("rmT").textContent = t; $("rmP").textContent = msg; $("rmOpts").innerHTML = opts || "";
    $("rmOk").textContent = ok; $("rmNo").hidden = !act; rmAct = act; $("restModal").classList.add("open");
    $("rmOpts").querySelectorAll(".rmop").forEach(b => b.onclick = () => { $("rmOpts").querySelectorAll(".rmop").forEach(x => x.classList.toggle("on", x === b)); rmSw(b.dataset.d, d); });
  };
  const pairOf = p.rs !== undefined ? d : p.sw;
  if (pairOf !== undefined && pairOf !== null && (p.rs !== undefined || p.sw)) {
    const o = S.rs[pairOf];
    if (o && S.done[o] || S.done[pairOf]) return;
    return show(`Batalkan istirahat ${hariL(pairOf)}?`, o ? `${hariL(pairOf)} kembali jadi hari belajar dan ${hariL(o)} jadi hari istirahat lagi.` : `${hariL(pairOf)} kembali jadi hari belajar sesuai jadwal.`, "", "Ya, batalkan", () => { delete S.rs[pairOf]; });
  }
  if (p.t === "Istirahat") return;
  if (p.t === "Tryout" || d === last) return show(`${hariL(d)} tidak bisa dijadikan istirahat`, d === last ? "H-1 SKD sudah hari tenang dan tidak bisa ditukar." : "Hari tryout dipertahankan supaya jadwal simulasi tidak bergeser.", "", "Mengerti", null);
  const wk = weekKey(d), days = PLAN.filter(x => weekKey(x.d) === wk && x.d !== last);
  const used = days.filter(x => x.t === "Istirahat").length;
  const swaps = days.filter(x => x.t === "Istirahat" && x.rs === undefined && x.d > TODAY && x.d !== d && !S.done[x.d]);
  const nm = d === TODAY ? "hari ini" : hariL(d);
  if (used < 2) return show(`Istirahat ${nm}?`, `Jatah istirahatmu minggu ini masih ${2 - used} hari. Sesi ${hariL(d)} (${p.f}) akan dilewati. Streak tetap aman.`, "", "Ya, istirahat", () => { S.rs[d] = ""; });
  if (!swaps.length) return show("Jatah istirahat sudah habis", "Kedua hari istirahat minggu ini sudah terpakai dan tidak ada yang bisa ditukar lagi.", "", "Mengerti", null);
  const opts = `<div class="rmlb">Tukar dengan</div><div class="rmops">${swaps.map((x, i) => `<button type="button" class="rmop ${i ? "" : "on"}" data-d="${x.d}">${hariL(x.d)}</button>`).join("")}</div><div class="rmsw" id="rmSw"></div><div class="rmins">Sesi belajar ${hariL(d)} pindah ke hari yang kamu pilih. Streak tetap aman.</div>`;
  show(`Istirahat ${nm}?`, `Jatah istirahatmu minggu ini sudah terpakai 2 hari. Pilih hari istirahat yang ditukar dengan ${hariL(d)}.`, opts, "Ya, istirahat", () => { S.rs[d] = $("rmOpts").querySelector(".rmop.on").dataset.d; });
  rmSw(swaps[0].d, d);
}
function rmSw(o, d) {
  const p = byDate[d];
  $("rmSw").innerHTML = `<div><b>${hariL(d)}</b>Istirahat</div><svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg><div style="text-align:right"><b>${hariL(o)}</b>${esc(p.f)}${p.m ? ` · ${p.m} mnt` : ""}</div>`;
}
$("rmNo").onclick = () => $("restModal").classList.remove("open");
$("restModal").onclick = e => { if (e.target === $("restModal")) $("restModal").classList.remove("open"); };
$("rmOk").onclick = () => { const f = rmAct; $("restModal").classList.remove("open"); if (f) { f(); save(); rebuild(); renderAll(); } };
$("stkWeek").onclick = e => { const el = e.target.closest(".sday[data-d]"); if (el) restDialog(el.dataset.d); };

function renderStreak() {
  const s = streakInfo(), mon = parse(weekKey(TODAY)), D = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
  $("stkNum").textContent = s.cur; $("stkBest").textContent = "Rekor " + Math.max(s.best, s.cur);
  $("stkWeek").innerHTML = D.map((n, i) => {
    const x = new Date(mon); x.setDate(mon.getDate() + i); const d = iso(x), p = byDate[d];
    let cls = "", ic = "";
    if (S.done[d]) { cls = "on"; ic = FIRE("#ff5a2c"); }
    else if (p && p.t === "Istirahat") { cls = "rest"; ic = `<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`; }
    else if (p && d < TODAY && wajib(p)) cls = "miss";
    return `<div class="sday" data-d="${d}"><div class="sfl ${cls} ${d === TODAY ? "t" : ""}">${ic}</div><span class="${d === TODAY ? "now" : ""}">${n}</span></div>`;
  }).join("");
  $("stkMsg").textContent = S.done[TODAY] ? "Hari ini sudah tercatat. Sampai besok!" : byDate[TODAY] && byDate[TODAY].t === "Istirahat" ? "Hari istirahat, streak tetap aman." : "Tandai selesai hari ini untuk jaga streak." + (s.lifeUsed ? " Nyawa cadangan minggu ini sudah terpakai." : "");
}
function fireCelebrate() {
  const s = streakInfo(), ov = $("fireOv"), soal = practiceRecs().reduce((a, r) => a + r.w, 0);
  $("fireNum").textContent = s.cur; $("fireSub").textContent = `Sesi hari ini tercatat.${soal ? ` Total ${nf(Math.round(soal))} soal sudah kamu kerjakan.` : ""}`;
  ov.classList.remove("show"); void ov.offsetWidth; ov.classList.add("show"); setTimeout(() => $("fireOk").focus(), 50);
}
$("fireOk").onclick = () => $("fireOv").classList.remove("show");
$("fireOv").onclick = e => { if (e.target === $("fireOv")) $("fireOv").classList.remove("show"); };

/* ---------- progres skor: tab latihan ---------- */
let pTab = (() => { try { return localStorage.getItem("skd-ptab") || "tryout"; } catch (e) { return "tryout"; } })(), rpOff = null, akRange = 30;
const SEC_COL = { TWK: "#b9b0ff", TIU: "#8b7cf6", TKP: "#ff5a2c" }, trOn = { TWK: true, TIU: true, TKP: true };
function setPTab(t) { pTab = t; try { localStorage.setItem("skd-ptab", t); } catch (e) {} }
function applyPTab() {
  document.querySelectorAll("#pTabs button").forEach(b => b.classList.toggle("on", b.dataset.t === pTab));
  $("pTry").style.display = pTab === "tryout" ? "" : "none"; $("pLat").style.display = pTab === "latihan" ? "" : "none"; $("pRw").style.display = pTab === "riwayat" ? "" : "none";
  const rc = practiceRecs().reduce((a, r) => a + r.w, 0);
  $("pTabTry").textContent = S.tryouts.length; $("pTabLat").textContent = nf(Math.round(rc)) + " soal";
  $("pTabRw").textContent = nf(Object.keys(S.ans).length);
}
document.querySelectorAll("#pTabs button").forEach(b => b.onclick = () => { location.hash = b.dataset.t === "tryout" ? "#tryout" : "#tryout/" + b.dataset.t; });
function weekRange(off) { const mon = parse(weekKey(TODAY)); mon.setDate(mon.getDate() + 7 * off); const sun = new Date(mon); sun.setDate(mon.getDate() + 6); return [iso(mon), iso(sun)]; }
const pct = (c, w) => w ? Math.round(c / w * 100) : null;
function weekStats(off) {
  const [a, b] = weekRange(off), recs = practiceRecs().filter(r => r.d >= a && r.d <= b), days = PLAN.filter(p => p.d >= a && p.d <= b);
  if (!days.length) return null;
  const past = days.filter(p => (p.d < TODAY || S.done[p.d]) && p.d <= TODAY && wajib(p)), dn = past.filter(p => S.done[p.d]).length;
  const tgt = days.reduce((t, p) => t + (p.t === "Istirahat" ? 0 : dayQs(p.d).length) + (bkMap()[p.d] != null ? (bkUnit(bkMap()[p.d]).n || 20) : 0), 0);
  const vol = recs.reduce((t, r) => t + r.w, 0), sec = agg(recs, r => r.s), all = agg(recs, () => "x").x;
  const sv = k => sec[k] && sec[k].w >= 10 ? pct(sec[k].c, sec[k].w) : null;
  return { a, b, n: Math.round(vol), kons: past.length ? Math.round(dn / past.length * 100) : null, vol: tgt ? Math.min(100, Math.round(vol / tgt * 100)) : null, acc: all && all.w >= 10 ? pct(all.c, all.w) : null, TWK: sv("TWK"), TIU: sv("TIU"), TKP: sv("TKP") };
}
function spiderSVG(cur, prev) {
  const ax = [["Konsistensi", "kons"], ["Volume latihan", "vol"], ["Akurasi", "acc"], ["TWK", "TWK"], ["TIU", "TIU"], ["TKP", "TKP"]];
  const W = 360, H = 290, cx = W / 2, cy = 148, R = 96, pt = (i, v) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [cx + Math.cos(a) * R * v / 100, cy + Math.sin(a) * R * v / 100]; };
  const poly = (o, st) => `<polygon points="${ax.map(([, k], i) => pt(i, (o && o[k]) || 0).join(",")).join(" ")}" ${st}/>`;
  let g = [25, 50, 75, 100].map(l => `<polygon points="${ax.map((_, i) => pt(i, l).join(",")).join(" ")}" fill="none" stroke="#26262a"/>`).join("");
  g += ax.map((_, i) => { const p = pt(i, 100); return `<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="#26262a"/>`; }).join("");
  const l50 = pt(0, 50); g += `<text x="${l50[0] + 4}" y="${l50[1] - 3}" fill="#5c5c64" font-size="10">50</text>`;
  if (prev) g += poly(prev, `fill="none" stroke="#8b8b93" stroke-width="1.4" stroke-dasharray="4 4"`);
  g += poly(cur, `fill="#ff5a2c" fill-opacity=".16" stroke="#ff5a2c" stroke-width="2" stroke-linejoin="round"`);
  ax.forEach(([lbl, k], i) => {
    const v = cur[k], p = pt(i, v || 0), q = pt(i, 128), anc = Math.abs(q[0] - cx) < 5 ? "middle" : q[0] > cx ? "start" : "end", dx = anc === "start" ? -16 : anc === "end" ? 16 : 0;
    const low = (k === "TIU" || k === "TWK" || k === "TKP") && v != null && v < 60;
    if (v != null) g += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#ff5a2c" stroke="#141416" stroke-width="2"/>`;
    g += `<text x="${q[0] + dx}" y="${q[1] - 5}" text-anchor="${anc}" fill="#8b8b93" font-size="12">${lbl}</text><text x="${q[0] + dx}" y="${q[1] + 13}" text-anchor="${anc}" fill="${low ? "#ff6b6b" : "#f4f4f5"}" font-size="15" font-weight="600">${v == null ? "–" : v}${prev ? `<tspan fill="#5c5c64" font-size="11" font-weight="400"> (${prev[k] == null ? "–" : prev[k]})</tspan>` : ""}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="spider" role="img" aria-label="Spider diagram rapor mingguan">${g}</svg>`;
}
function rapotInsight(c, p) {
  if (!c.n) return "Belum ada latihan tercatat di minggu ini. Kerjakan latihan harian atau isi skor booklet supaya rapornya terisi.";
  const sec = ["TIU", "TWK", "TKP"].filter(k => c[k] != null).sort((a, b) => c[a] - c[b]), weak = sec[0], th = { TIU: 80 / 175, TWK: 65 / 150, TKP: 166 / 225 };
  let m = p && p.n ? `Volume ${c.n >= p.n ? "naik" : "turun"} <b>${c.n >= p.n ? "+" : ""}${c.n - p.n} soal</b> dari minggu lalu. ` : `<b>${c.n} soal</b> dikerjakan minggu ini. `;
  if (weak) m += `Akurasi terendah di <b>${weak}</b> (${c[weak]}%)${c[weak] < Math.round(th[weak] * 100) + 10 ? ", masih dekat ambang lolos. Prioritaskan minggu depan." : "."}`;
  else m += "Akurasi per bagian muncul setelah minimal 10 soal per bagian.";
  if (c.kons != null && c.kons < 70) m += ` Konsistensi baru <b>${c.kons}%</b>, jaga ritme sesi wajib.`;
  return m;
}
function trendSVG(W) {
  const weeks = []; for (let o = -7; o <= 0; o++) { const [a, b] = weekRange(o); if (b >= PLAN[0].d || o === 0) weeks.push({ o, a, b }); }
  const recs = practiceRecs(), H = 230, pl = 36, pb = 24, pt0 = 18, x = i => pl + 14 + i * ((W - pl - 28) / Math.max(weeks.length - 1, 1)), y = v => pt0 + (H - pt0 - pb) * (1 - v / 100);
  let g = [0, 25, 50, 75, 100].map(v => `<line x1="${pl}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#1f1f23"/><text x="0" y="${y(v) + 4}" fill="#5c5c64" font-size="11">${v}%</text>`).join("");
  weeks.forEach((w, i) => { const [, m, d] = w.a.split("-"); g += `<text x="${x(i)}" y="${H - 4}" fill="#5c5c64" font-size="11" text-anchor="middle">${+d} ${BULAN[+m - 1]}</text>`; });
  let any = false;
  ["TWK", "TIU", "TKP"].forEach(k => {
    if (!trOn[k]) return;
    const vals = weeks.map(w => { const a = agg(recs.filter(r => r.s === k && r.d >= w.a && r.d <= w.b), () => "x").x; return a && a.w >= 3 ? a.c / a.w * 100 : null; });
    let seg = []; const segs = []; vals.forEach((v, i) => { if (v == null) { if (seg.length) segs.push(seg); seg = []; } else seg.push([x(i), y(v)]); }); if (seg.length) segs.push(seg);
    segs.forEach(s => { any = true; g += s.length > 1 ? `<polyline points="${s.map(p => p.join(",")).join(" ")}" fill="none" stroke="${SEC_COL[k]}" stroke-width="2.2" stroke-linejoin="round"/>` : ""; s.forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${SEC_COL[k]}" stroke="#141416" stroke-width="1.5"/>`); });
    const li = vals.map((v, i) => v == null ? -1 : i).filter(i => i >= 0).pop();
    if (li != null) g += `<text x="${x(li) + (li === vals.length - 1 ? -4 : 0)}" y="${y(vals[li]) - 9}" fill="#f4f4f5" font-size="12" font-weight="600" text-anchor="${li === vals.length - 1 ? "end" : "middle"}">${Math.round(vals[li])}%</text>`;
  });
  return { svg: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`, any, weeks };
}
function trendInsight() {
  const recs = practiceRecs(), [a0] = weekRange(-3), [a1] = weekRange(0), out = [];
  ["TIU", "TWK", "TKP"].forEach(k => {
    const now = agg(recs.filter(r => r.s === k && r.d >= since(13)), () => "x").x, old = agg(recs.filter(r => r.s === k && r.d < since(13) && r.d >= since(41)), () => "x").x;
    if (now && now.w >= 10) out.push({ k, now: Math.round(now.c / now.w * 100), old: old && old.w >= 10 ? Math.round(old.c / old.w * 100) : null });
  });
  if (!out.length) return "Tren muncul setelah kamu mengerjakan latihan harian atau mengisi skor booklet (minimal 10 soal per bagian).";
  const low = out.slice().sort((a, b) => a.now - b.now)[0], up = out.filter(o => o.old != null).sort((a, b) => (b.now - b.old) - (a.now - a.old))[0];
  return (up && up.now !== up.old ? `${up.k} ${up.now > up.old ? "naik" : "turun"} dari <b>${up.old}%</b> ke <b>${up.now}%</b> dalam 2 minggu terakhir. ` : "") + `Akurasi terendah saat ini: <b>${low.k} ${low.now}%</b>.`;
}
function renderLatihan() {
  if (rpOff == null) { const c0 = weekStats(0), c1 = weekStats(-1); rpOff = c0 && c0.n ? 0 : c1 && c1.n ? -1 : 0; }
  const box = $("trBox"), W = Math.max(Math.floor(box.clientWidth || box.parentElement.clientWidth - 52), 260), tr = trendSVG(W);
  $("trChips").innerHTML = ["TWK", "TIU", "TKP"].map(k => `<button class="chip2 ${trOn[k] ? "" : "off"}" data-k="${k}"><i style="background:${SEC_COL[k]}"></i>${k}</button>`).join("");
  $("trChips").querySelectorAll("button").forEach(b => b.onclick = () => { trOn[b.dataset.k] = !trOn[b.dataset.k]; renderLatihan(); });
  box.innerHTML = tr.any || !practiceRecs().length ? `<div class="chartbox">${tr.svg}</div>` : `<div class="chartbox">${tr.svg}</div>`;
  $("trIns").innerHTML = trendInsight();
  const c = weekStats(rpOff) || weekStats(0), p = weekStats(rpOff - 1);
  const [a, b] = weekRange(rpOff), wi = PLAN.length ? Math.floor((parse(a) - parse(weekKey(PLAN[0].d))) / 6048e5) + 1 : 1;
  $("rpLbl").innerHTML = `<b>${fmt(a)} – ${fmt(b)}</b><small>Minggu ke-${Math.max(wi, 1)}${rpOff === 0 ? " · minggu ini" : ""}</small>`;
  $("rpPrev").disabled = !weekStats(rpOff - 1); $("rpNext").disabled = rpOff >= 0;
  $("rpSvg").innerHTML = c ? spiderSVG(c, p && p.n ? p : null) : "";
  $("rpIns").innerHTML = c ? rapotInsight(c, p) : "–";
  document.querySelectorAll("#akSeg button").forEach(x => x.classList.toggle("on", +x.dataset.r === akRange));
  const recs = practiceRecs().filter(r => !akRange || r.d >= since(akRange)), m = agg(recs, r => r.s);
  $("akList").innerHTML = ["TWK", "TIU", "TKP"].map(k => {
    const x = m[k], v = x ? Math.round(x.c / x.w * 100) : null, wr = x ? Math.round(x.w - x.c) : 0;
    return `<div class="akrow"><b>${k}</b><div class="akbar"><i style="width:${v || 0}%;background:${v != null && v < 60 ? "var(--red)" : SEC_COL[k]}"></i></div><div class="akv">${v == null ? "–" : v + "%"}<small>${x ? `${Math.round(x.w)} soal · ${k === "TKP" ? "poin " + Math.round(x.c * 5) + "/" + Math.round(x.w * 5) : wr + " salah"}` : "belum ada data"}</small></div></div>`;
  }).join("");
  const pr = prioList().filter(x => x.acc < .85).slice(0, 5);
  setTimeout(() => $("smList").querySelectorAll(".smrow").forEach(r => r.onclick = r.onkeydown = e => { if (e.type === "keydown" && e.key !== "Enter") return; rwTopic = r.dataset.k; rwFilter = "Salah"; rwDays = 7; rwLimit = 20; location.hash = "#tryout/riwayat"; }), 0);
  $("smList").innerHTML = pr.length ? pr.map(x => `<div class="smrow" role="button" tabindex="0" data-k="${x.k}" title="Lihat soal yang salah"><span class="smtag ${x.s}">${x.s}</span><div class="smt"><b>${esc(BK_LBL[x.k] || x.k)}</b><small>${x.w} soal · ${x.wrong} salah · ${x.days} hari latihan</small></div><div class="smv ${x.acc < .6 ? "low" : ""}">${Math.round(x.acc * 100)}%<small>akurasi</small></div></div>`).join("") + `<p class="sub small" style="margin-top:6px">Topik ini otomatis lebih sering muncul di latihan booklet harian.</p>`
    : `<div class="empty" style="min-height:160px"><div><b>${practiceRecs().length ? "Belum ada topik lemah" : "Data belum cukup"}</b><span class="sub">${practiceRecs().length ? "Semua sub-materi dengan minimal 10 soal punya akurasi di atas 85%." : "Daftar ini terisi otomatis setelah minimal 10 soal per sub-materi dalam 30 hari terakhir."}</span></div></div>`;
}
$("rpPrev").onclick = () => { rpOff--; renderLatihan(); };
$("rpNext").onclick = () => { if (rpOff < 0) { rpOff++; renderLatihan(); } };
document.querySelectorAll("#akSeg button").forEach(b => b.onclick = () => { akRange = +b.dataset.r; renderLatihan(); });

/* ---------- progres skor: tab riwayat ---------- */
let rwFilter = "Semua", rwTopic = null, rwDays = 7, rwLimit = 20;
let rwView = (() => { try { return localStorage.getItem("skd-rwview") || "day"; } catch (e) { return "day"; } })();
const qKey = q => q.group === "TKP" ? "tkp" : QZ2BK[LBL2Q[q.topicLabel]] || q.group.toLowerCase();
/* Semua = soal yang sudah dijawab. Belum dijawab = soal hari yang sudah lewat (atau hari ini) yang belum dikerjakan. */
function rwKeep(q) {
  const v = S.ans[q.id], done = v != null;
  if (rwTopic && qKey(q) !== rwTopic) return false;
  if (rwFilter === "Belum dijawab") return !done;
  if (!done) return false;
  if (rwFilter === "Salah") return !isCorrect(q, v);
  return rwFilter === "Semua" || q.group === rwFilter;
}
function renderRiwayat() {
  const tabs = ["Semua", "TIU", "TWK", "TKP", "Salah", "Belum dijawab"];
  $("rwFilter").innerHTML = tabs.map(t => `<button class="${rwFilter === t ? "on" : ""}">${t}</button>`).join("");
  $("rwFilter").querySelectorAll("button").forEach(b => b.onclick = () => { rwFilter = b.textContent; rwDays = 7; rwLimit = 20; renderRiwayat(); });
  $("rwIc").classList.toggle("mod", rwView === "all");
  $("rwPop").querySelectorAll(".rwrd").forEach(r => { const on = r.dataset.v === rwView; r.classList.toggle("on", on); r.setAttribute("aria-checked", on); });
  $("rwTopic").innerHTML = rwTopic ? `<div class="rwtopic">Sub-materi: <b>${esc(BK_LBL[rwTopic] || rwTopic)}</b><button class="linkbtn dim" id="rwTopicX">Hapus filter ×</button></div>` : "";
  if (rwTopic) $("rwTopicX").onclick = () => { rwTopic = null; renderRiwayat(); };
  const days = PLAN.filter(p => p.d <= TODAY).map(p => p.d).reverse();
  const groups = days.map(d => { const qs = dayQs(d); return { d, qs, vis: qs.filter(rwKeep) }; }).filter(g => g.vis.length);
  let h = "", shown = 0, more = false;
  if (!groups.length) h = `<div class="empty" style="min-height:220px"><div><b>${Object.keys(S.ans).length ? "Tidak ada soal di filter ini" : "Belum ada riwayat latihan"}</b><span class="sub">${Object.keys(S.ans).length ? "Coba filter lain." : "Kerjakan latihan soal harian di Belajar Harian, hasilnya muncul di sini."}</span></div></div>`;
  else if (rwView === "day") {
    const since7 = iso(new Date(parse(TODAY).getTime() - (rwDays - 1) * 864e5)), list = groups.filter(g => g.d >= since7);
    const use = list.length ? list : groups.slice(0, 1);
    h = use.map(g => {
      const ans = g.qs.filter(q => S.ans[q.id] != null), ok = ans.filter(q => isCorrect(q, S.ans[q.id])).length;
      return `<div class="rwday"><div class="rwhd"><b>${esc(fmtL(g.d).replace(/ \d{4}$/, ""))}</b><span class="pill">${ans.length ? `${ok}/${g.qs.length} benar` : "belum dikerjakan"}</span><i></i></div><div class="quiz">${g.vis.map(q => qCard(q, g.qs.indexOf(q) + 1)).join("")}</div></div>`;
    }).join("");
    more = groups.some(g => g.d < (use.length ? since7 : use[0].d));
    if (more) h += `<button class="btn rwmore" id="rwMore">Tampilkan 7 hari sebelumnya</button>`;
  } else {
    const all = []; groups.forEach(g => g.vis.forEach(q => all.push([q, g.qs.indexOf(q) + 1, g.d])));
    h = `<div class="quiz rwall">${all.slice(0, rwLimit).map(([q, no, d]) => qCard(q, no, d)).join("")}</div>`;
    if (all.length > rwLimit) h += `<button class="btn rwmore" id="rwMore">Tampilkan lebih banyak (${all.length - rwLimit} lagi)</button>`;
  }
  $("rwList").innerHTML = h;
  if ($("rwMore")) $("rwMore").onclick = () => { if (rwView === "day") rwDays += 7; else rwLimit += 20; renderRiwayat(); };
  $("rwList").querySelectorAll(".q").forEach(el => el.querySelectorAll(".opt:not([disabled])").forEach(b => b.onclick = () => { S.ans[el.dataset.id] = +b.dataset.k; save(); renderRiwayat(); applyPTab(); }));
}
$("rwIc").onclick = e => { e.stopPropagation(); const o = !$("rwPop").classList.contains("open"); $("rwPop").classList.toggle("open", o); $("rwIc").classList.toggle("on", o); $("rwIc").setAttribute("aria-expanded", o); };
$("rwPop").querySelectorAll(".rwrd").forEach(r => r.onclick = () => { rwView = r.dataset.v; try { localStorage.setItem("skd-rwview", rwView); } catch (e) {} $("rwPop").classList.remove("open"); $("rwIc").classList.remove("on"); rwDays = 7; rwLimit = 20; renderRiwayat(); });
document.addEventListener("click", e => { if (!$("rwPop").contains(e.target) && !$("rwIc").contains(e.target)) { $("rwPop").classList.remove("open"); $("rwIc").classList.remove("on"); } });

/* ---------- tryout list ---------- */
function renderTryList() {
  const T = S.tryouts.map((t, i) => ({ ...t, i })).sort((a, b) => b.date.localeCompare(a.date));
  const c = (v, k) => `<span class="${FM.pass[k] == null ? "" : v >= FM.pass[k] ? "ok" : "no"}">${v}</span>`;
  $("tryList").innerHTML = T.length ? `<div class="tl h"><span>Tanggal</span><span>TWK</span><span>TIU</span><span>TKP</span><span>Total</span><span></span></div>` + T.map(t => `<div class="tl"><span>${fmt(t.date)}</span>${c(t.twk, "twk")}${c(t.tiu, "tiu")}${c(t.tkp, "tkp")}<b style="font-weight:500" class="${FM.total ? (total(t) >= FM.total ? "ok" : "no") : ""}">${total(t)}</b><button class="mini" data-i="${t.i}">Ubah</button></div>`).join("") : `<p class="sub">Belum ada tryout tercatat.</p>`;
  $("tryList").querySelectorAll("[data-i]").forEach(b => b.onclick = () => openModal(null, +b.dataset.i));
}

/* ---------- referensi ---------- */
/* ---------- referensi saya (link & catatan buatan pengguna) ---------- */
const IC_LINK = `<svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg>`, IC_NOTE = `<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`;
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
let myFilter = "Semua";
function myRefHTML(r, menu = true) {
  const tag = r.sec ? `<span class="rtag">${esc(r.sec)}</span>` : "";
  const more = menu ? `<button class="rmore" type="button" data-menu="${esc(r.id)}" aria-label="Menu">⋯</button>` : "";
  if (r.type === "note") return `<div class="ref mine note" data-open="${esc(r.id)}" role="button" tabindex="0"><span class="ri n">${IC_NOTE}</span><span class="rb"><b>${esc(r.title)}</b><span class="nt">${esc(r.text || "")}</span></span>${tag}${more}</div>`;
  return `<a class="ref mine" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="ri">${IC_LINK}</span><span class="rb"><b>${esc(r.title || hostOf(r.url))}</b>${r.desc ? `<span>${esc(r.desc)}</span>` : ""}<span class="host">${esc(hostOf(r.url))}</span></span>${tag}${more}</a>`;
}
function bindMyRefs(root) {
  root.querySelectorAll("[data-open]").forEach(el => { el.onclick = e => { if (!e.target.closest(".rmore,.rmenu")) openRef(el.dataset.open); }; el.onkeydown = e => { if (e.key === "Enter") openRef(el.dataset.open); }; });
  root.querySelectorAll("[data-menu]").forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    const open = b.parentElement.querySelector(".rmenu"); document.querySelectorAll(".rmenu").forEach(m => m.remove()); if (open) return;
    const m = document.createElement("div"); m.className = "rmenu";
    m.innerHTML = `<button type="button" data-a="edit">Ubah</button><button type="button" data-a="del" class="danger">Hapus</button>`;
    m.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); const a = ev.target.dataset.a; m.remove(); if (a === "edit") openRef(b.dataset.menu); if (a === "del") delRef(b.dataset.menu); };
    b.parentElement.appendChild(m);
  });
}
document.addEventListener("click", e => { if (!e.target.closest(".rmenu,.rmore")) document.querySelectorAll(".rmenu").forEach(m => m.remove()); });
function myRefsCard() {
  const all = S.myrefs || [], secs = ["Semua", ...["Umum", "TWK", "TIU", "TKP", "SKB"].filter(k => all.some(r => r.sec === k))];
  if (!secs.includes(myFilter)) myFilter = "Semua";
  const list = all.filter(r => myFilter === "Semua" || r.sec === myFilter);
  const chips = all.length > 5 && secs.length > 2 ? `<div class="qfilter" id="myFilter">${secs.map(k => `<button type="button" class="${myFilter === k ? "on" : ""}">${k}</button>`).join("")}</div>` : "";
  return `<div class="card" style="grid-column:span 12" id="myRefs"><div class="chead"><h2><span class="dots"></span>Referensi saya</h2><button class="btn primary" id="btnRefAdd" type="button"><svg class="pico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Tambah</button></div>${chips}
    ${all.length ? `<div class="refs">${list.map(r => myRefHTML(r)).join("")}</div>` : `<div class="empty myempty"><div><b>Belum ada referensi</b><span class="sub">Simpan link atau catatan belajarmu sendiri di sini.</span></div></div>`}</div>`;
}
let refEdit = null;
const RM = $("refModal");
function setSeg(el, v) { el.dataset.val = v; el.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === v)); }
function setRefType(t) { setSeg($("refType"), t); RM.querySelector(".rf-link").style.display = t === "link" ? "" : "none"; RM.querySelector(".rf-note").style.display = t === "note" ? "" : "none"; }
["refType", "refSec"].forEach(id => $(id).querySelectorAll("button").forEach(b => b.onclick = () => { if (id === "refType") setRefType(b.dataset.v); else setSeg($(id), b.dataset.v); }));
function openRef(id = null) {
  const r = id ? (S.myrefs || []).find(x => x.id === id) : null; refEdit = r ? r.id : null;
  $("refTitle").textContent = r ? (r.type === "note" ? "Catatan" : "Ubah link") : "Tambah referensi";
  setRefType(r ? r.type : "link"); setSeg($("refSec"), r ? r.sec || "" : "");
  $("refType").style.display = r ? "none" : "";
  $("rUrl").value = r && r.url || ""; $("rLTitle").value = r && r.type === "link" ? r.title || "" : ""; $("rDesc").value = r && r.desc || "";
  $("rNTitle").value = r && r.type === "note" ? r.title : ""; $("rText").value = r && r.text || "";
  $("refDel").style.display = r ? "" : "none"; $("refErr").textContent = "";
  RM.classList.add("open"); setTimeout(() => (r && r.type === "note" ? $("rText") : r ? $("rUrl") : $("rUrl")).focus(), 50);
}
async function delRef(id) {
  const r = (S.myrefs || []).find(x => x.id === id); if (!r) return;
  if (!await ask({ title: "Hapus referensi ini?", body: `<b class="w">${esc(r.title || hostOf(r.url))}</b> akan dihapus dari semua perangkatmu.`, ok: "Hapus" })) return;
  S.myrefs = S.myrefs.filter(x => x.id !== id); save(); renderAll(); toast("Referensi dihapus");
}
$("refCancel").onclick = () => RM.classList.remove("open");
RM.onclick = e => { if (e.target === RM) RM.classList.remove("open"); };
$("refDel").onclick = () => { const id = refEdit; RM.classList.remove("open"); delRef(id); };
$("refForm").onsubmit = e => {
  e.preventDefault();
  const type = $("refType").dataset.val, sec = $("refSec").dataset.val, it = { type, sec, at: Date.now() };
  if (type === "link") {
    let u = $("rUrl").value.trim(); if (!u) { $("refErr").textContent = "Isi link-nya dulu."; return; }
    if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    try { const x = new URL(u); if (!x.hostname.includes(".")) throw 0; } catch (err) { $("refErr").textContent = "Link-nya belum valid, coba cek lagi."; return; }
    Object.assign(it, { url: u, title: $("rLTitle").value.trim(), desc: $("rDesc").value.trim() });
  } else {
    const t = $("rNTitle").value.trim(); if (!t) { $("refErr").textContent = "Isi judul catatan dulu."; return; }
    Object.assign(it, { title: t, text: $("rText").value.trim() });
  }
  S.myrefs = S.myrefs || [];
  if (refEdit) Object.assign(S.myrefs.find(x => x.id === refEdit), it);
  else S.myrefs.unshift(Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }, it));
  S.myrefs.sort((a, b) => (b.at || 0) - (a.at || 0));
  RM.classList.remove("open"); save(); renderAll(); toast(refEdit ? "Referensi diperbarui" : "Referensi disimpan");
};

function renderRefs() {
  const titles = { umum: "Tryout & simulasi", TWK: "TWK", TIU: "TIU", TKP: "TKP", SKB: "SKB " + (P.jabatan || "") }, R = Object.assign({}, REFS, { SKB: skbRefs() });
  $("refGrid").innerHTML = myRefsCard() + Object.keys(R).map(k => `<div class="card" style="grid-column:span ${k === "umum" ? 12 : 6}"><div class="chead"><h2><span class="dots"></span>${esc(titles[k])}</h2></div><div class="refs">${R[k].map(([t, u, d]) => `<a class="ref" href="${esc(u)}" target="_blank" rel="noopener"><span class="ri"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg></span><span><b>${esc(t)}</b><span>${esc(d)}</span><span class="host">${esc(new URL(u).hostname)}</span></span></a>`).join("")}</div></div>`).join("")
    + `<div class="card" style="grid-column:span 12"><div class="chead"><h2><span class="dots"></span>Backup progres</h2></div><p class="sub">Progres tersimpan di browser ini, dan ikut tersinkron kalau kamu masuk dengan Google. Backup file berguna kalau tidak memakai akun.</p><div class="row2" style="max-width:420px"><button class="btn" onclick="document.getElementById('btnExport').click()">Simpan backup</button><button class="btn" onclick="document.getElementById('btnImport').click()">Pulihkan backup</button></div></div>`
    + `<div class="card" style="grid-column:span 12"><div class="chead"><h2><span class="dots"></span>Cara pakai latihan soal</h2></div><p class="sub">Setiap tanggal punya 12 soal sesuai topik jadwal (6 soal di hari tryout dan hari opsional). Porsi terbanyak untuk bagian terlemahmu (sekarang: <b class="w">${WEAK}</b>). Soal hitungan dibuat otomatis dengan angka berbeda tiap hari, soal TWK, verbal, logika, dan TKP diambil dari bank soal. Tingkat kesulitan: fase 1 lebih banyak mudah, fase 3–4 lebih banyak sulit. Di hari "buku kesalahan" dan weekend, soal yang pernah kamu jawab salah muncul lagi. Soal ini untuk latihan dan bukan soal resmi, jadi tetap kerjakan tryout lengkap di situs tryout.</p></div>`;
  bindMyRefs($("refGrid"));
  $("btnRefAdd").onclick = () => openRef();
  if ($("myFilter")) $("myFilter").querySelectorAll("button").forEach(b => b.onclick = () => { myFilter = b.textContent; renderRefs(); });
}

/* ---------- modal tryout ---------- */
let editIdx = null;
const I = { d: $("tDate"), twk: $("tTwk"), tiu: $("tTiu"), tkp: $("tTkp") }, M = $("modal");
const upSum = () => { $("tSum").textContent = total({ twk: I.twk.value, tiu: I.tiu.value, tkp: I.tkp.value }); };
["twk", "tiu", "tkp"].forEach(k => I[k].oninput = upSum);
function openModal(date, idx = null) {
  editIdx = idx; const t = idx != null ? S.tryouts[idx] : null;
  I.d.value = t ? t.date : (date || TODAY); I.twk.value = t ? t.twk : ""; I.tiu.value = t ? t.tiu : ""; I.tkp.value = t ? t.tkp : "";
  $("tDel").style.display = t ? "block" : "none"; upSum(); M.classList.add("open"); setTimeout(() => I.twk.focus(), 50);
}
$("btnTryout").onclick = () => openModal(null);
$("tCancel").onclick = () => M.classList.remove("open");
M.onclick = e => { if (e.target === M) M.classList.remove("open"); };
$("tSave").onclick = () => {
  const t = { date: I.d.value || TODAY, twk: Math.min(+I.twk.value || 0, 150), tiu: Math.min(+I.tiu.value || 0, 175), tkp: Math.min(+I.tkp.value || 0, 225) };
  if (!total(t)) { toast("Isi minimal satu nilai"); return; }
  if (editIdx != null) S.tryouts[editIdx] = t; else S.tryouts.push(t);
  if (byDate[t.date]) S.done[t.date] = true;
  save(); M.classList.remove("open"); renderAll(); toast(`Skor ${total(t)} tersimpan`);
};
$("tDel").onclick = async () => { if (editIdx == null || !await ask({ title: "Hapus skor tryout ini?", body: "Skor yang dihapus tidak bisa dikembalikan.", ok: "Hapus" })) return; S.tryouts.splice(editIdx, 1); save(); M.classList.remove("open"); renderAll(); toast("Skor dihapus"); };

/* ---------- backup ---------- */
$("btnExport").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" })); a.download = `backup-skd-${TODAY}.json`; a.click(); toast("Backup diunduh"); };
$("btnImport").onclick = () => $("fileImport").click();
$("fileImport").onchange = e => {
  const f = e.target.files[0]; if (!f) return; const r = new FileReader();
  r.onload = () => { try { const x = JSON.parse(r.result); if (!x.done) throw 0; S = Object.assign({ done: {}, min: {}, mood: {}, tryouts: [], extra: {}, ans: {}, myrefs: [], bk: {}, qt: {}, rs: {}, tiu: {} }, x); BKC = RECC = null; save(); renderAll(); toast("Backup dipulihkan"); } catch (err) { toast("File backup tidak valid"); } };
  r.readAsText(f); e.target.value = "";
};

function skbRefs() {
  const j = P.jabatan || "", slug = j.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (/pranata komputer ahli pertama/i.test(j)) return REFS.SKB;
  return [["Formasi " + (j || "jabatanmu") + " di rekrutmencpns.id", "https://rekrutmencpns.id/formasi/jabatan/" + slug, "Daftar formasi dan instansi yang membuka jabatan ini."], ["Materi SKB per jabatan", "https://rekrutmencpns.id/materi", "Cari jabatanmu di bagian materi SKB."], ["Kisi-kisi SKB " + j, "https://www.google.com/search?q=" + encodeURIComponent("kisi-kisi SKB " + j + " " + (P.instansi || "") + " 2026"), "Cari pengumuman kisi-kisi resmi dari instansimu."]];
}

/* ---------- form profil (dipakai onboarding & pengaturan) ---------- */
const HARI_TRY = [[1, "Sen"], [2, "Sel"], [3, "Rab"], [4, "Kam"], [5, "Jum"], [6, "Sab"], [0, "Min"]];
const lists = { instansi: null, jabatan: {} };
function instansiItems() {
  const set = new Set([...(lists.instansi || []), ...INSTANSI_LIST, ...PELAMAR_SNAPSHOT.rows.map(r => r.instansi), ...(pelamar.data.rows || []).map(r => r.instansi)]);
  return [...set].sort((a, b) => a.localeCompare(b, "id")).map(n => ({ v: n }));
}
function jabatanItems(ins) {
  const key = Object.keys(JABATAN_TOP).find(k => norm(k) === norm(ins)) || ins;
  const top = lists.jabatan[ins] || (JABATAN_TOP[key] || []).map(([nama, jumlah]) => ({ nama, jumlah }));
  const seen = new Set(), out = [];
  top.forEach(j => { if (!seen.has(j.nama)) { seen.add(j.nama); out.push({ v: j.nama, n: j.jumlah, g: "Dibuka di " + (ins || "instansi ini") }); } });
  JABATAN_UMUM.forEach(n => { if (!seen.has(n)) { seen.add(n); out.push({ v: n, g: "Jabatan umum" }); } });
  return out;
}
async function fetchLists(ins) {
  try {
    if (ins == null) { if (lists.instansi) return; const r = await fetch("/api/formasi"); const j = await r.json(); if (j.instansi && j.instansi.length > 20) lists.instansi = j.instansi; }
    else if (ins && !lists.jabatan[ins]) { const r = await fetch("/api/formasi?instansi=" + encodeURIComponent(ins)); const j = await r.json(); if (j.jabatan && j.jabatan.length) lists.jabatan[ins] = j.jabatan; }
  } catch (e) {}
}
/* Dropdown yang bisa dicari + boleh ketik sendiri. */
function combo(el, getItems, onPick) {
  const inp = el.querySelector("input"), list = el.querySelector(".clist"); let hi = -1, shown = [];
  function draw() {
    const q = norm(inp.value), toks = q.split(" ").filter(Boolean), all = getItems();
    shown = all.filter(it => { const n = norm(it.v); return toks.every(t => n.includes(t)); }).slice(0, 60);
    let h = "", g = null;
    shown.forEach((it, i) => { if (it.g && it.g !== g) { g = it.g; h += `<div class="grp">${esc(g)}</div>`; } h += `<button type="button" data-i="${i}" class="${i === hi ? "hi" : ""}"><span>${esc(it.v)}</span>${it.n ? `<small>${nf(it.n)} formasi</small>` : ""}</button>`; });
    const typed = inp.value.trim();
    if (typed && !all.some(it => norm(it.v) === norm(typed))) h += `<button type="button" data-free="1" class="free"><span>Pakai yang kuketik: “${esc(typed)}”</span></button>`;
    if (!h) h = `<div class="grp">Ketik nama untuk mencari</div>`;
    list.innerHTML = h; list.classList.add("open");
    list.querySelectorAll("button").forEach(b => b.onmousedown = e => { e.preventDefault(); pick(b.dataset.free ? typed : shown[+b.dataset.i].v); });
  }
  function pick(v) { inp.value = v; list.classList.remove("open"); hi = -1; onPick && onPick(v); }
  inp.onfocus = () => { hi = -1; draw(); inp.select(); };
  inp.oninput = () => { hi = -1; draw(); };
  inp.onblur = () => setTimeout(() => list.classList.remove("open"), 120);
  inp.onkeydown = e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); hi = Math.max(0, Math.min(shown.length - 1, hi + (e.key === "ArrowDown" ? 1 : -1))); draw(); const b = list.querySelector(".hi"); b && b.scrollIntoView({ block: "nearest" }); }
    else if (e.key === "Enter") { e.preventDefault(); if (hi >= 0 && shown[hi]) pick(shown[hi].v); else if (inp.value.trim()) pick(inp.value.trim()); }
    else if (e.key === "Escape") list.classList.remove("open");
  };
  el.refresh = () => { if (document.activeElement === inp) draw(); };
}
function seg(name, opts, val) { return `<div class="seg" data-name="${name}" data-val="${esc(val)}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" class="${String(v) === String(val) ? "on" : ""}">${l}</button>`).join("")}</div>`; }
function formHTML(p) {
  const ft = p.firstTryout || {};
  return `<div class="pf-step" data-step="0"><h3>Target Formasi</h3>
    <div class="field"><label>Nama panggilan</label><input name="nama" maxlength="30" value="${esc(p.nama || "")}" placeholder="misal: Fikry"></div>
    <div class="field"><label>Target Instansi</label><div class="combo" id="cbIns"><input name="instansi" value="${esc(p.instansi || "")}" placeholder="Cari instansi, misal: pertanian"><div class="clist"></div></div><span class="hint">Jika tidak tersedia, silahkan ketik sendiri atau tulis Lainnya</span></div>
    <div class="field"><label>Target Jabatan</label><div class="combo" id="cbJab"><input name="jabatan" value="${esc(p.jabatan || "")}" placeholder="Cari jabatan, misal: pranata komputer"><div class="clist"></div></div><span class="hint">Jika tidak tersedia, silahkan ketik sendiri atau tulis Lainnya</span></div>
    <div class="pf-row">
      <div class="field"><label>Unit / lokasi penempatan (opsional)</label><input name="lokasi" maxlength="60" value="${esc(p.lokasi || "")}" placeholder="misal: Pusdatin, Jakarta"></div>
      <div class="field"><label>Jenis formasi</label><select name="formasi">${Object.entries(SKDPlan.FORMASI).map(([k, f]) => `<option value="${k}" ${p.formasi === k ? "selected" : ""}>${f.label}</option>`).join("")}</select></div>
    </div>
    <label class="chk"><input type="checkbox" name="sudahSubmit" ${p.sudahSubmit ? "checked" : ""}><span>Saya sudah submit lamaran di SSCASN<br><span class="small" style="color:var(--dim)">Kalau belum, jadwal minggu pertama ikut memuat persiapan dokumen &amp; submit.</span></span></label>
  </div>
  <div class="pf-step" data-step="1"><h3>Jadwal Belajar</h3>
    <div class="pf-row">
      <div class="field"><label>Mulai belajar</label><input type="date" name="startDate" value="${p.startDate}"></div>
      <div class="field"><label>Tanggal SKD</label><input type="date" name="skdDate" value="${p.skdDate}"></div>
    </div>
    <span class="hint" style="display:block;font-size:12px;color:var(--dim);margin-top:6px">SKD berlangsung 2–21 Feb 2027. Kalau kartu ujian sudah keluar, isi tanggal pastinya.</span>
    <div class="field"><label>Waktu belajar per hari kerja</label>${seg("minutes", [[60, "1 jam"], [90, "1,5 jam"], [120, "2 jam"], [150, "2,5 jam"], [180, "3 jam"]], p.minutes)}</div>
    <div class="field"><label>Weekend</label>${seg("weekend", [["libur", "Libur"], ["opsional", "Opsional (ganti bolos)"], ["aktif", "Tetap belajar"]], p.weekend)}</div>
    <div class="field"><label>Hari tryout mingguan</label>${seg("tryoutDay", HARI_TRY, p.tryoutDay)}</div>
  </div>
  <div class="pf-step" data-step="2"><h3>Titik Awal &amp; Target</h3>
    <div class="field"><label>Skor tryout pertama (opsional)</label>
      <div class="pf-row" style="grid-template-columns:repeat(3,1fr)"><input type="number" name="ftTwk" min="0" max="150" placeholder="TWK" value="${ft.twk ?? ""}" inputmode="numeric"><input type="number" name="ftTiu" min="0" max="175" placeholder="TIU" value="${ft.tiu ?? ""}" inputmode="numeric"><input type="number" name="ftTkp" min="0" max="225" placeholder="TKP" value="${ft.tkp ?? ""}" inputmode="numeric"></div>
      <span class="hint">${S.tryouts.length ? `Kamu sudah mencatat ${S.tryouts.length} skor tryout, jadi ini boleh dikosongkan.` : "Belum pernah tryout? Kosongkan saja, hari pertama jadwalmu jadi tryout diagnosis."}</span></div>
    <div class="field"><label>Bagian yang paling ingin dikejar</label>${seg("weak", [["auto", "Otomatis"], ["TIU", "TIU (hitungan & logika)"], ["TWK", "TWK"], ["TKP", "TKP"]], p.weak)}<span class="hint">Otomatis = dari skor tryout di atas (bagian paling jauh dari ambang batas). Kalau kosong, dianggap TIU.</span></div>
    <div class="field"><label>Target skor total</label><input type="number" name="target" min="200" max="550" value="${p.target}" inputmode="numeric"><span class="hint">Aman untuk kebanyakan formasi: 350+. Formasi ketat (banyak pelamar) sebaiknya 380+.</span></div>
  </div>`;
}
function mountForm(form, p) {
  form.innerHTML = formHTML(p);
  form.querySelectorAll(".seg").forEach(sg => sg.querySelectorAll("button").forEach(b => b.onclick = () => { sg.dataset.val = b.dataset.v; sg.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); form.dispatchEvent(new Event("input")); }));
  const ins = form.querySelector("#cbIns"), jab = form.querySelector("#cbJab"), insInp = ins.querySelector("input");
  combo(ins, instansiItems, v => { fetchLists(v).then(() => jab.refresh()); form.querySelector("[name=jabatan]").focus(); });
  combo(jab, () => jabatanItems(insInp.value.trim()));
  fetchLists(null).then(() => ins.refresh());
  if (p.instansi) fetchLists(p.instansi);
}
function readForm(form) {
  const f = n => form.querySelector(`[name=${n}]`), sv = n => form.querySelector(`.seg[data-name=${n}]`).dataset.val, num = n => f(n).value === "" ? null : Math.max(0, +f(n).value);
  const ft = { twk: num("ftTwk"), tiu: num("ftTiu"), tkp: num("ftTkp") };
  return {
    nama: f("nama").value.trim(), instansi: f("instansi").value.trim(), jabatan: f("jabatan").value.trim(), lokasi: f("lokasi").value.trim(),
    formasi: f("formasi").value, sudahSubmit: f("sudahSubmit").checked,
    startDate: f("startDate").value, skdDate: f("skdDate").value, minutes: +sv("minutes"), weekend: sv("weekend"), tryoutDay: +sv("tryoutDay"),
    firstTryout: ft.twk != null || ft.tiu != null || ft.tkp != null ? { twk: Math.min(ft.twk || 0, 150), tiu: Math.min(ft.tiu || 0, 175), tkp: Math.min(ft.tkp || 0, 225) } : null,
    weak: sv("weak"), target: Math.min(Math.max(+f("target").value || 350, 100), 550)
  };
}
function checkForm(v, step) {
  if (step == null || step === 0) { if (!v.instansi) return "Pilih atau ketik instansi incaranmu."; if (!v.jabatan) return "Pilih atau ketik jabatan incaranmu."; }
  if (step == null || step === 1) { if (!v.startDate || !v.skdDate) return "Isi tanggal mulai dan tanggal SKD."; if (v.skdDate <= v.startDate) return "Tanggal SKD harus setelah tanggal mulai belajar."; const n = Math.round((parse(v.skdDate) - parse(v.startDate)) / 864e5); if (n < 7) return "Jarak mulai belajar ke SKD minimal 7 hari."; if (n > 400) return "Jarak ke SKD terlalu jauh (maks ~1 tahun)."; }
  return "";
}
function applyProfile(v) {
  const first = !S.profile;
  S.profile = Object.assign({}, v, { drive: (S.profile || {}).drive, savedAt: Date.now() });
  if (v.firstTryout && !S.tryouts.length) S.tryouts.push(Object.assign({ date: v.startDate <= TODAY ? v.startDate : TODAY }, v.firstTryout));
  rebuild(); selDay = focusDay(); save(); renderAll();
  toast(first ? `Jadwal ${PLAN.length} hari siap. Semangat${v.nama ? ", " + v.nama : ""}!` : "Pengaturan disimpan, jadwal dibuat ulang");
}

/* Onboarding: wajib masuk Google dulu. Akun yang belum punya jadwal lanjut ke 3 langkah (Formasi, Jadwal, Target). */
let obStep = 0, obUser = null, authKnown = false, obTimer = null;
const OB = $("ob"), obForm = $("obForm");
function obPane(id) { ["obWait", "obPaneLogin", "obPaneForm"].forEach(x => { $(x).style.display = x === id ? "" : "none"; }); OB.classList.add("open"); OB.querySelector(".mbox").scrollTop = 0; }
function openOnboarding() {
  if (!obUser) return obPane(authKnown ? "obPaneLogin" : "obWait");
  const pr = Object.assign({}, P); if (!pr.nama && obUser.name) pr.nama = obUser.name;
  mountForm(obForm, pr); obStep = 0;
  $("obWho").innerHTML = `${obUser.photo ? `<img src="${esc(obUser.photo)}" alt="" referrerpolicy="no-referrer">` : `<span class="av">${esc((obUser.name || obUser.email || "?").charAt(0).toUpperCase())}</span>`}<div class="ob-whotx"><b>${esc(obUser.name || obUser.email)}</b><small>${esc(obUser.email)} · tersinkron</small></div><svg viewBox="0 0 24 24" class="ob-ok"><path d="M20 6L9 17l-5-5"/></svg>`;
  obPane("obPaneForm"); showStep();
}
function closeOnboarding() { OB.classList.remove("open"); }
function showStep() {
  obForm.querySelectorAll(".pf-step").forEach(x => x.classList.toggle("on", +x.dataset.step === obStep));
  $("obSteps").querySelectorAll("i").forEach((x, i) => x.classList.toggle("on", i <= obStep));
  $("obLbls").querySelectorAll("span").forEach((x, i) => x.classList.toggle("on", i === obStep));
  $("obStepTxt").textContent = `Langkah ${obStep + 1} dari 3`;
  $("obBack").style.display = obStep ? "" : "none";
  $("obNext").textContent = obStep === 2 ? "Buat jadwalku" : "Lanjut";
  $("obErr").textContent = "";
  OB.querySelector(".mbox").scrollTop = 0;
}
$("obBack").onclick = () => { if (obStep) { obStep--; showStep(); } };
$("obNext").onclick = () => {
  const v = readForm(obForm), err = checkForm(v, obStep);
  if (err) { $("obErr").textContent = err; return; }
  if (obStep < 2) { obStep++; showStep(); return; }
  closeOnboarding(); applyProfile(v);
};
$("obLogin").onclick = () => { $("obLoginErr").textContent = ""; $("btnSync").click(); };
$("obLocal").onclick = closeOnboarding;
/* Dipanggil sync.js setelah status login diketahui (dan data cloud sudah digabung). */
window.SKD.onAuth = u => {
  authKnown = true; clearTimeout(obTimer);
  obUser = u ? { name: u.displayName || "", email: u.email || "", photo: u.photoURL || "" } : null;
  if (!u) { $("obLocal").hidden = true; return openOnboarding(); }
  if (S.profile) closeOnboarding(); else openOnboarding();
};
window.SKD.loginError = m => { $("obLoginErr").textContent = m; };

/* Halaman Pengaturan */
const PROF_KEYS = ["nama", "instansi", "jabatan", "lokasi", "formasi", "sudahSubmit", "startDate", "skdDate", "minutes", "weekend", "tryoutDay", "firstTryout", "weak", "target"];
const SCHED_KEYS = ["startDate", "skdDate", "minutes", "weekend", "tryoutDay", "weak", "firstTryout", "sudahSubmit"];
const same = (a, b, k) => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null);
const PH_COL = { "1 Fondasi": "var(--purple)", "2 Penguatan": "var(--orange)", "3 Simulasi": "var(--yellow)", "4 Pemantapan": "var(--green)" };
function planStats(pr) {
  const r = SKDPlan.build(effProfile(pr), TODAY), L = r.plan, c = t => L.filter(p => p.t === t).length;
  const phases = []; L.forEach(p => { const last = phases[phases.length - 1]; if (last && last.p === p.p) last.n++; else phases.push({ p: p.p, d: p.d, n: 1 }); });
  const mix = SKDQuiz.MIX[r.weak].full;
  return { n: L.length, from: L[0].d, to: L[L.length - 1].d, belajar: c("Belajar"), tryout: c("Tryout"), opsional: c("Opsional"), jam: Math.round(L.filter(wajib).reduce((a, p) => a + p.m, 0) / 60), phases, weak: r.weak, mix, fm: r.formasi, target: +pr.target || 350 };
}
function previewHTML(nw, old) {
  const row = (lbl, k, fmtV = v => v, sub = "") => { const a = old ? old[k] : null, b = nw[k], ch = old && a !== b; return `<div class="sp-row"><span>${lbl}${sub ? `<small>${sub}</small>` : ""}</span><b>${ch ? `<s>${fmtV(a)}</s> → <em>${fmtV(b)}</em>` : fmtV(b)}</b></div>`; };
  const pass = nw.fm.total ? `TIU ≥ ${nw.fm.pass.tiu} · total ≥ ${nw.fm.total}` : `TWK ≥ ${nw.fm.pass.twk} · TIU ≥ ${nw.fm.pass.tiu} · TKP ≥ ${nw.fm.pass.tkp}`;
  const m = nw.mix, tiu = m.num + m.non;
  return `<div class="sp-rows">
    ${row("Durasi", "n", v => v + " hari", `${fmt(nw.from)} – ${fmt(nw.to)}`)}
    ${row("Sesi belajar", "belajar")}${row("Tryout", "tryout")}${row("Hari opsional", "opsional")}
    ${row("Total belajar wajib", "jam", v => "± " + v + " jam")}
  </div>
  <div class="sp-sec"><span class="sp-lbl">Fase belajar</span>
    <div class="pbar sp-phase">${nw.phases.map(f => `<i style="width:${f.n / nw.n * 100}%;background:${PH_COL[f.p]}"></i>`).join("")}</div>
    <div class="sp-leg">${nw.phases.map(f => `<span><i style="background:${PH_COL[f.p]}"></i>${f.p.slice(2)} · ${fmt(f.d)}</span>`).join("")}</div></div>
  <div class="sp-sec"><span class="sp-lbl">Soal latihan harian</span><p>${tiu + m.twk + m.tkp} soal · ${tiu} TIU · ${m.twk} TWK · ${m.tkp} TKP <small>(fokus ${nw.weak}${old && old.weak !== nw.weak ? `, sebelumnya ${old.weak}` : ""})</small></p></div>
  <div class="sp-sec"><span class="sp-lbl">Ambang batas & target</span><p>${pass} · Target ${nw.target}${old && old.target !== nw.target ? ` <small>(sebelumnya ${old.target})</small>` : ""}</p></div>`;
}
function renderSettings() {
  const form = $("setForm");
  if (!form.dataset.mounted || form.dataset.for !== String(S.profile && S.profile.savedAt)) {
    mountForm(form, P); form.dataset.mounted = 1; form.dataset.for = String(S.profile && S.profile.savedAt);
    form.oninput = settingsChanged;
  }
  settingsChanged();
}
function settingsChanged() {
  const v = readForm($("setForm")), e = checkForm(v), base = S.profile || {};
  const changed = !S.profile || PROF_KEYS.some(k => !same(v, base, k)), sched = !S.profile || SCHED_KEYS.some(k => !same(v, base, k));
  $("setErr").textContent = e;
  ["setSave", "setSave2"].forEach(id => $(id).disabled = !changed || !!e);
  $("setState").textContent = e ? "Periksa isian" : changed ? "Ada perubahan" : "Belum ada perubahan"; $("setState").classList.toggle("on", changed && !e);
  if (e) return;
  const nw = planStats(v), old = S.profile && changed ? planStats(base) : null;
  $("setPrev").innerHTML = previewHTML(nw, old) + (sched && S.profile ? `<p class="sp-warn">Jadwal dan soal latihan akan dibuat ulang. Jawaban latihan di hari yang soalnya berubah akan kosong lagi.</p>` : "");
}
async function saveSettings() {
  const v = readForm($("setForm")), err = checkForm(v);
  if (err) { $("setErr").textContent = err; return; }
  const base = S.profile || {}, sched = S.profile && SCHED_KEYS.some(k => !same(v, base, k));
  if (sched && !await ask({ title: "Buat ulang jadwal?", body: "Jadwal dan soal latihan akan dibuat ulang dari pengaturan baru. Tanda selesai, skor tryout, dan kegiatan tambahan tetap tersimpan.", ok: "Simpan" })) return;
  applyProfile(v); $("setForm").dataset.for = String(S.profile.savedAt); settingsChanged();
}
$("setSave").onclick = $("setSave2").onclick = saveSettings;

/* ---------- profil, jadwal otomatis ---------- */
function dataStart() {
  const ds = [...Object.keys(S.done), ...Object.keys(S.extra), ...S.tryouts.map(t => t.date), ...Object.keys(S.ans).map(k => (k.match(/\d{4}-\d{2}-\d{2}/) || [])[0]).filter(Boolean)].filter(d => d <= TODAY).sort();
  return ds[0] || TODAY;
}
function guessProfile() {
  const p = SKDPlan.defaults(TODAY); p.startDate = dataStart();
  return p;
}
/* Profil yang dipakai membuat jadwal: kalau fokus "otomatis" dan skor awal kosong, pakai tryout pertama yang tercatat. */
function effProfile(pr) {
  const prof = Object.assign({}, pr);
  if (!prof.firstTryout && S.tryouts.length) { const t0 = [...S.tryouts].sort((a, b) => a.date.localeCompare(b.date))[0]; if (!prof.weak || prof.weak === "auto") prof.weak = SKDPlan.weakest({ weak: "auto", firstTryout: t0 }); }
  return prof;
}
function rebuild() {
  const prof = effProfile(S.profile || guessProfile());
  const r = SKDPlan.build(prof, TODAY);
  PLAN = r.plan; P = Object.assign({}, r.profile, { weak: (S.profile && S.profile.weak) || "auto" }); WEAK = r.weak; FM = r.formasi;
  byDate = Object.fromEntries(PLAN.map(p => [p.d, p])); IDX = Object.fromEntries(PLAN.map((p, i) => [p.d, i]));
  SKD = parse(P.skdDate); TARGET = +P.target || 350; quizCache = {};
  applyRest();
  SKDQuiz.setPlan(PLAN, WEAK);
  if (typeof selDay !== "undefined" && !byDate[selDay]) selDay = focusDay();
  MILES = [
    !P.sudahSubmit && TODAY <= "2026-12-21" && { d: "2026-12-16", t: "Submit SSCASN", s: "Batas aman · tutup 21 Des", c: "var(--orange)" },
    { d: "2027-01-05", t: "Hasil administrasi", s: "5–8 Jan 2027", c: "var(--purple)" },
    { d: P.skdDate, t: "SKD kamu", s: fmtL(P.skdDate), c: "var(--yellow)" },
    { d: "2027-03-01", t: "Hasil SKD", s: "1–7 Mar 2027", c: "var(--green)" },
    { d: "2027-03-30", t: "SKB CAT", s: "30 Mar–6 Apr 2027", c: "var(--purple)" }
  ].filter(Boolean).sort((a, b) => a.d.localeCompare(b.d));
  const weeks = Math.ceil(PLAN.length / 7), wd = { 60: "1 jam", 90: "1,5 jam", 120: "2 jam", 150: "2,5 jam", 180: "3 jam" }[P.minutes] || P.minutes + " menit";
  VIEWS.jadwal[1] = `Rencana ${weeks} minggu sampai SKD`;
  VIEWS.ringkasan[1] = P.nama ? `Halo ${P.nama}, ini progres belajar SKD-mu` : "Progres belajar SKD kamu sekilas";
  $("sideJab").textContent = P.jabatan || "Belum diisi"; $("sideIns").textContent = [P.instansi, P.lokasi].filter(Boolean).join(" · ") || "Atur di Pengaturan";
  $("heroSkd").textContent = "SKD-mu " + fmtL(P.skdDate);
  $("heatPill").textContent = weeks + " minggu";
  $("planSub").textContent = `Maksimal ${wd} per hari kerja. Weekend ${{ libur: "libur", opsional: "opsional", aktif: "tetap belajar (lebih ringan)" }[P.weekend]}. Fokus terbesar: ${WEAK}.`;
  document.querySelectorAll(".tgtLbl").forEach(e => e.textContent = "Target " + TARGET);
  $("footPass").textContent = passText();
  ["twk", "tiu", "tkp"].forEach(k => $("l" + k[0].toUpperCase() + k.slice(1)).textContent = `maks ${MAXS[k]}` + (FM.pass[k] != null ? ` · lolos ≥${FM.pass[k]}` : ""));
  if (view && VIEWS[view]) { $("viewSub").textContent = VIEWS[view][1]; }
}

/* ---------- Latihan TIU: paket 35 soal, timer, kunci & pembahasan di akhir ---------- */
const TB = window.SKDTiu || { paket: [], total: 0, menit: 35 };
const TV = { mode: "list", pid: null, i: 0, f: "Semua", sure: 0 };
let tStart = 0, tTick = null;
const tPk = id => TB.paket.find(p => p.id === id);
const tSt = id => (S.tiu || (S.tiu = {}))[id] || (S.tiu[id] = { ans: {}, rg: [], el: 0, st: "", at: 0 });
const tLim = () => (TB.menit || 35) * 60;
const tEl = id => { const st = tSt(id); return st.el + (tStart && TV.pid === id ? (Date.now() - tStart) / 1000 : 0); };
const tPass = () => (FM && FM.pass && FM.pass.tiu) || 80;
function tiuFig(F, w) {
  w = w || 56; let g = "";
  const fill = f => f ? 'fill="currentColor"' : 'fill="none"';
  (F || []).forEach(p => {
    const [t] = p;
    if (t === "arr") g += `<g transform="rotate(${p[1]} 30 30)"><path d="M30 47V15M21 24l9-10 9 10" fill="none"/></g>`;
    else if (t === "tri") { const s = p[3] || 1, r = 17 * s; g += `<g transform="rotate(${p[1]} 30 30)"><polygon points="30,${30 - r} ${30 + r * .95},${30 + r * .8} ${30 - r * .95},${30 + r * .8}" ${fill(p[2])}/></g>`; }
    else if (t === "sq") { const h = 15 * (p[2] || 1); g += `<rect x="${30 - h}" y="${30 - h}" width="${2 * h}" height="${2 * h}" rx="${h > 8 ? 2 : 1}" ${fill(p[1])}/>`; }
    else if (t === "ci") g += `<circle cx="30" cy="30" r="${16 * (p[2] || 1)}" ${fill(p[1])}/>`;
    else if (t === "poly") { const n = p[1], pts = []; for (let k = 0; k < n; k++) { const an = -Math.PI / 2 + k * 2 * Math.PI / n; pts.push((30 + 17 * Math.cos(an)).toFixed(1) + "," + (30 + 17 * Math.sin(an)).toFixed(1)); } g += `<polygon points="${pts.join(" ")}" ${fill(p[2])}/>`; }
    else if (t === "dots") {
      const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]], 7: [[-1, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [1, 1]] }[p[1]] || [];
      g += `<rect x="12" y="12" width="36" height="36" rx="6" fill="none" stroke-opacity=".35"/>` + P.map(([x, y]) => `<circle cx="${30 + x * 11}" cy="${30 + y * 11}" r="3.6" fill="currentColor" stroke="none"/>`).join("");
    }
    else if (t === "F") g += `<g transform="translate(30 30) scale(${p[2] ? -1 : 1} ${p[3] ? -1 : 1}) rotate(${p[1]}) translate(-30 -30)"><polygon points="22,13 40,13 40,19.5 28.5,19.5 28.5,27 36,27 36,33 28.5,33 28.5,47 22,47" fill="currentColor" stroke="none"/></g>`;
  });
  return `<svg class="tfig" viewBox="0 0 60 60" width="${w}" height="${w}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${g}</svg>`;
}
const tQText = q => esc(q.q).replace(/\n/g, "<br>");
function tFigRow(q) {
  if (!q.fig) return "";
  const r = q.fig.row, box = F => `<span class="tfb">${F ? tiuFig(F) : '<b class="tqm">?</b>'}</span>`;
  let h;
  if (q.fig.ana) h = `${box(r[0])}<span class="tsep">:</span>${box(r[1])}<span class="tsep">=</span>${box(r[2])}<span class="tsep">:</span>${box(r[3])}`;
  else h = r.map(box).join("");
  if (q.fig.mirror) h += `<span class="tmir ${q.fig.mirror === "bawah" ? "b" : ""}" title="cermin"></span>`;
  return `<div class="tfrow ${q.fig.mirror === "bawah" ? "col" : ""}">${h}</div>`;
}
const tOpt = (q, j) => Array.isArray(q.o[j]) ? tiuFig(q.o[j], 50) : esc(q.o[j]);
function tiuRun() {
  if (tStart || view !== "tiu" || TV.mode !== "exam" || document.hidden) return;
  tStart = Date.now(); clearInterval(tTick);
  tTick = setInterval(() => {
    const left = tLim() - tEl(TV.pid);
    if ($("tTime")) $("tTime").textContent = mmss(Math.max(0, left));
    if ($("tTimer")) $("tTimer").classList.toggle("low", left < 300);
    if (left <= 0) { tiuFinish(); return; }
    if (Date.now() - tStart > 10000) tiuCommit();
  }, 1000);
}
function tiuCommit() { if (!tStart || !TV.pid) return; const st = tSt(TV.pid); st.el = Math.min(tLim(), st.el + (Date.now() - tStart) / 1000); st.at = Date.now(); tStart = Date.now(); save(); }
function tiuStop() { tiuCommit(); tStart = 0; clearInterval(tTick); }
document.addEventListener("visibilitychange", () => { if (document.hidden) tiuStop(); else tiuRun(); });
window.addEventListener("pagehide", tiuCommit);
function tiuStart(id) {
  const st = tSt(id);
  if (st.st !== "run") { st.ans = {}; st.rg = []; st.el = 0; st.st = "run"; st.at = Date.now(); save(); }
  Object.assign(TV, { mode: "exam", pid: id, i: 0, sure: 0 });
  const un = tPk(id).qs.findIndex((q, i) => st.ans[i] == null); if (un > 0) TV.i = un;
  renderTiu(); window.scrollTo(0, 0);
}
function tiuFinish() {
  const id = TV.pid, pk = tPk(id), st = tSt(id); tiuStop();
  const b = pk.qs.filter((q, i) => st.ans[i] === q.a).length;
  st.res = { b, n: pk.qs.length, dur: Math.round(Math.min(tLim(), st.el)), at: Date.now(), ans: Object.assign({}, st.ans), rg: st.rg.slice() };
  st.st = "done"; st.at = Date.now(); save();
  Object.assign(TV, { mode: "res", f: "Semua" }); renderTiu(); window.scrollTo(0, 0);
}
function tiuList() {
  const cards = [];
  for (let k = 0; k < Math.max(TB.total, TB.paket.length); k++) {
    const pk = TB.paket[k];
    if (!pk) { cards.push(`<div class="tpk off"><b>Paket ${k + 1}</b><div class="tsc">–</div><span class="tbad">Segera hadir</span><small>35 soal · ${TB.menit} menit</small><span class="tgo g">Belum tersedia</span></div>`); continue; }
    const st = (S.tiu || {})[pk.id], r = st && st.res, run = st && st.st === "run";
    const sc = r ? r.b * 5 : null, ok = sc != null && sc >= tPass();
    cards.push(`<div class="tpk"><b>${pk.nama}</b>
      <div class="tsc">${sc != null ? `${sc}<small> /${r.n * 5}</small>` : `<span style="color:var(--muted)">–</span>`}</div>
      ${r ? `<span class="tbad ${ok ? "ok" : "no"}">${ok ? `Lulus ambang ${tPass()}` : `Di bawah ${tPass()}`}</span>` : `<span class="tbad">${run ? "Sedang dikerjakan" : "Belum dikerjakan"}</span>`}
      <small>${run ? `${Object.keys(st.ans).length}/${pk.qs.length} dijawab · sisa ${mmss(Math.max(0, tLim() - st.el))}` : r ? `${fmtL(new Date(r.at).toISOString().slice(0, 10)).replace(/^\w+, /, "").replace(/ \d{4}$/, "")} · ${mmss(r.dur)}` : `${pk.qs.length} soal · ${TB.menit} menit`}</small>
      <div class="tbtns">${run ? `<button class="tgo" data-go="${pk.id}">Lanjutkan</button>` : r ? `<button class="tgo g" data-res="${pk.id}">Lihat hasil</button><button class="tgo g sm" data-go="${pk.id}" title="Ulangi paket">Ulangi</button>` : `<button class="tgo" data-go="${pk.id}">Mulai</button>`}</div></div>`);
  }
  return `<div class="card c-full"><div class="chead" style="margin-bottom:4px"><h2><span class="dots"></span>Paket latihan</h2></div>
    <p class="sub">${Math.max(TB.total, TB.paket.length)} paket · 35 soal · ${TB.menit} menit · semua soal buatan sendiri</p>
    <div class="tgrid">${cards.join("")}</div>
    <div class="insight" style="margin-top:16px">Komposisi tiap paket mengikuti SKD: 15 verbal dan penalaran (sinonim, antonim, analogi, silogisme, analitis, bacaan), 15 numerik (berhitung, perbandingan, deret, soal cerita), dan 5 figural. Benar +5, salah atau kosong 0. Kunci dan pembahasan muncul setelah kamu menekan Selesai.</div></div>`;
}
function tiuExam() {
  const pk = tPk(TV.pid), st = tSt(TV.pid), q = pk.qs[TV.i], n = pk.qs.length, done = Object.keys(st.ans).length, left = tLim() - tEl(TV.pid);
  const nums = pk.qs.map((x, i) => `<button class="tn ${st.ans[i] != null ? "a" : ""} ${st.rg.includes(i) ? "f" : ""} ${i === TV.i ? "c" : ""}" data-n="${i}">${i + 1}</button>`).join("");
  const un = n - done;
  return `<div class="card c-full texam">
    <div class="thd"><div class="tht"><h2>${pk.nama}</h2><span class="sub">Soal ${TV.i + 1} dari ${n} · ${done} dijawab</span></div>
      <div class="qsw ttimer ${left < 300 ? "low" : ""}" id="tTimer"><span class="qdot"></span><span id="tTime">${mmss(Math.max(0, left))}</span></div>
      <button class="pill calnb" id="tClose" aria-label="Tutup" title="Tutup (progres tersimpan)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="tlay"><div class="tq">
      <span class="ttag">${esc(q.s)} · ${esc(q.k)}</span>
      <p class="tqt">${tQText(q)}</p>${tFigRow(q)}
      <div class="topts">${q.o.map((o, j) => `<button class="top ${st.ans[TV.i] === j ? "sel" : ""} ${Array.isArray(o) ? "fig" : ""}" data-o="${j}"><span class="tlt">${"ABCDE"[j]}</span><span class="tot">${tOpt(q, j)}</span></button>`).join("")}</div>
      <div class="tnav"><button class="btn" id="tPrev" ${TV.i ? "" : "disabled"}>‹ Sebelumnya</button><button class="btn tflag ${st.rg.includes(TV.i) ? "on" : ""}" id="tFlag">${st.rg.includes(TV.i) ? "Ragu ✓" : "Tandai ragu"}</button><button class="btn" id="tNext" ${TV.i < n - 1 ? "" : "disabled"}>Berikutnya ›</button></div>
    </div>
    <div class="tside"><div class="sub small" style="margin-bottom:8px">Nomor soal</div><div class="tnums">${nums}</div>
      <div class="tleg"><span><i class="a"></i>dijawab</span><span><i class="f"></i>ragu</span></div>
      <button class="btn primary tfin" id="tFin">${TV.sure ? (un ? `Yakin? ${un} soal belum dijawab` : "Yakin selesai?") : "Selesai & lihat hasil"}</button></div></div></div>`;
}
function tiuRes() {
  const pk = tPk(TV.pid), st = tSt(TV.pid), r = st.res; if (!r) { TV.mode = "list"; return tiuList(); }
  const sc = r.b * 5, ok = sc >= tPass(), by = {};
  pk.qs.forEach((q, i) => { const k = q.k; by[k] = by[k] || [0, 0]; by[k][1]++; if (r.ans[i] === q.a) by[k][0]++; });
  const rows = Object.entries(by).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1]).map(([k, [b, t]]) => { const p = b / t; return `<div class="tsm"><span>${esc(k)}</span><span class="pbar"><i style="width:${p * 100}%;background:${p >= .8 ? "var(--green)" : p >= .5 ? "#FF9C1B" : "var(--red)"}"></i></span><span>${b}/${t}</span></div>`; }).join("");
  const list = pk.qs.map((q, i) => ({ q, i })).filter(({ q, i }) => TV.f === "Salah" ? r.ans[i] !== q.a : TV.f === "Ragu" ? (r.rg || []).includes(i) : true);
  const LV = ["", "mudah", "sedang", "sulit"], LC = ["", "lv1", "lv2", "lv3"];
  const cards = list.map(({ q, i }) => {
    const u = r.ans[i], right = u === q.a;
    const opt = j => `<div class="top rv ${j === q.a ? "ok" : "bad"} ${Array.isArray(q.o[j]) ? "fig" : ""}"><span class="tlt">${"ABCDE"[j]}</span><span class="tot">${tOpt(q, j)}</span><small>${j === q.a ? (right ? "kunci · jawabanmu" : "kunci") : "jawabanmu"}</small></div>`;
    return `<div class="trv"><div class="trh"><span class="ttag">${esc(q.s)} · ${esc(q.k)}</span><span class="tlv ${LC[q.lv]}">${LV[q.lv]}</span>${(r.rg || []).includes(i) ? `<span class="tlv lvr">ragu</span>` : ""}<span class="tno">No. ${i + 1}</span></div>
      <p class="tqt sm">${tQText(q)}</p>${tFigRow(q)}
      ${u == null ? `<div class="tempty">Tidak dijawab</div>` : ""}${u != null && !right ? opt(u) : ""}${opt(q.a)}
      <div class="tpb"><div class="tps"><span class="tpn">1</span><div><b>Jawaban lengkap</b>${esc(q.p[0])}</div></div><div class="tps"><span class="tpn">2</span><div><b>Alasan</b>${esc(q.p[1])}</div></div>${q.p[2] ? `<div class="tps"><span class="tpn f">3</span><div><b class="o">Cara cepat</b>${esc(q.p[2])}</div></div>` : ""}</div></div>`;
  }).join("");
  const wrong = pk.qs.filter((q, i) => r.ans[i] !== q.a).length, empty = pk.qs.filter((q, i) => r.ans[i] == null).length;
  return `<div class="card c-full">
    <div class="thd"><div class="tht"><h2>Hasil ${pk.nama}</h2><span class="sub">${fmtL(new Date(r.at).toISOString().slice(0, 10))} · selesai dalam ${mmss(r.dur)}</span></div>
      <button class="pill calnb" id="tBack" aria-label="Kembali"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="tstats"><div class="tst"><small>Skor TIU</small><div>${sc} <span>/${r.n * 5}</span></div></div><div class="tst"><small>Benar</small><div style="color:var(--green)">${r.b}</div></div><div class="tst"><small>Salah / kosong</small><div style="color:var(--red)">${wrong - empty} / ${empty}</div></div><div class="tst"><small>Ambang TIU ${tPass()}</small><div style="color:${ok ? "var(--green)" : "var(--red)"}">${ok ? "Lulus" : "Belum lulus"}</div></div></div>
    <div class="tsmh">Per sub-materi</div>${rows}
    <div class="chips2 tfil">${["Semua", "Salah", "Ragu"].map(f => `<button class="${TV.f === f ? "on" : ""}" data-f="${f}">${f}</button>`).join("")}</div>
    <div class="tgrid2">${cards || `<p class="sub">Tidak ada soal di filter ini.</p>`}</div>
    <div class="tnav end"><button class="btn" id="tBack2">Kembali ke daftar</button><button class="btn primary" id="tAgain">Ulangi paket</button></div></div>`;
}
function renderTiu() {
  const box = $("tiuBox"); if (!box) return;
  if (TV.mode === "exam" && (!tPk(TV.pid) || tSt(TV.pid).st !== "run")) TV.mode = "list";
  box.innerHTML = `<div class="grid">${TV.mode === "exam" ? tiuExam() : TV.mode === "res" ? tiuRes() : tiuList()}</div>`;
  if (TV.mode === "exam") tiuRun(); else tiuStop();
}
$("tiuBox").onclick = e => {
  const t = e.target.closest("button"); if (!t) return;
  const st = TV.pid ? tSt(TV.pid) : null;
  if (t.dataset.go) return tiuStart(t.dataset.go);
  if (t.dataset.res) { Object.assign(TV, { mode: "res", pid: t.dataset.res, f: "Semua" }); renderTiu(); return window.scrollTo(0, 0); }
  if (t.dataset.f) { TV.f = t.dataset.f; return renderTiu(); }
  if (t.dataset.n != null) { TV.i = +t.dataset.n; TV.sure = 0; return renderTiu(); }
  if (t.dataset.o != null) { const j = +t.dataset.o; if (st.ans[TV.i] === j) delete st.ans[TV.i]; else st.ans[TV.i] = j; st.at = Date.now(); TV.sure = 0; save(); return renderTiu(); }
  if (t.id === "tPrev") { TV.i--; TV.sure = 0; return renderTiu(); }
  if (t.id === "tNext") { TV.i++; TV.sure = 0; return renderTiu(); }
  if (t.id === "tFlag") { const k = st.rg.indexOf(TV.i); if (k >= 0) st.rg.splice(k, 1); else st.rg.push(TV.i); save(); return renderTiu(); }
  if (t.id === "tFin") { if (!TV.sure) { TV.sure = 1; renderTiu(); setTimeout(() => { if (TV.sure && TV.mode === "exam") { TV.sure = 0; renderTiu(); } }, 4000); return; } return tiuFinish(); }
  if (t.id === "tClose" || t.id === "tBack" || t.id === "tBack2") { tiuStop(); TV.mode = "list"; renderTiu(); return window.scrollTo(0, 0); }
  if (t.id === "tAgain") { st.st = ""; return tiuStart(TV.pid); }
};

function renderAll() {
  BKC = RECC = null; if (bkMigrate()) save();
  if (view === "ringkasan") { renderTop(); renderStreak(); renderToday(); renderChart("chartMini", "insightMini", 250); renderHeat(); renderPelamarMini(); renderTime(); renderMood(); renderMile(); }
  else if (view === "harian") renderHarian();
  else if (view === "jadwal") { renderWeek(); renderPlan(); }
  else if (view === "tryout") { applyPTab(); if (pTab === "latihan") renderLatihan(); else if (pTab === "riwayat") renderRiwayat(); else { renderChart("chartFull", "insightFull", 320); renderTryList(); } }
  else if (view === "tiu") renderTiu();
  else if (view === "pelamar") renderPelamar();
  else if (view === "referensi") renderRefs();
  else if (view === "pengaturan") renderSettings();
}
let rsz, lastPP = perPage(); window.addEventListener("resize", () => { clearTimeout(rsz); rsz = setTimeout(() => { applySide(); if (view === "harian" && perPage() !== lastPP) { lastPP = perPage(); qPage = 0; renderQuiz(byDate[selDay]); } if (view === "ringkasan") renderChart("chartMini", "insightMini", 250); else if (view === "tryout") { if (pTab === "latihan") renderLatihan(); else renderChart("chartFull", "insightFull", 320); } }, 150); });
route();
if (!pelamar.loaded) loadPelamar();
if (!S.profile) openOnboarding();
/* Kalau layanan login tidak termuat (mis. offline), tampilkan pesan; data lokal tetap bisa dibuka. */
obTimer = setTimeout(() => { if (authKnown) return; authKnown = true; obPane("obPaneLogin"); $("obLoginErr").textContent = "Belum bisa terhubung ke Google. Periksa koneksi lalu coba lagi."; if (S.profile) $("obLocal").hidden = false; }, 8000);
})();
