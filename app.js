(function () {
"use strict";
const $ = id => document.getElementById(id);
const KEY = "skd-tracker-v1";
const PASS = { twk: 65, tiu: 80, tkp: 166 }, TARGET = 337, SKD = new Date(2027, 1, 2);
const FAV = [/pertanian/i, /pusat statistik/i, /pendidikan tinggi/i];
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const HARI_L = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BULAN_L = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const CAT_COL = { TIU: "var(--purple)", TWK: "var(--purple2)", TKP: "var(--orange)", Tryout: "var(--green)", Tambahan: "var(--yellow)", Lainnya: "#4a4a52" };
const MOODS = [["😣", "Capek"], ["😕", "Kurang"], ["😐", "Biasa"], ["🙂", "Oke"], ["😃", "Semangat"]];
const MILES = [
  { d: "2026-12-16", t: "Submit SSCASN", s: "Batas aman · tutup 21 Des", c: "var(--orange)" },
  { d: "2027-01-05", t: "Hasil administrasi", s: "5–8 Jan 2027", c: "var(--purple)" },
  { d: "2027-02-02", t: "Pelaksanaan SKD", s: "2–21 Feb 2027", c: "var(--yellow)" },
  { d: "2027-03-01", t: "Hasil SKD", s: "1–7 Mar 2027", c: "var(--green)" },
  { d: "2027-03-30", t: "SKB CAT", s: "30 Mar–6 Apr 2027", c: "var(--purple)" }
];
const VIEWS = { ringkasan: ["Ringkasan", "Progres belajar SKD kamu sekilas"], harian: ["Belajar Harian", "Kegiatan, latihan soal, dan referensi per tanggal"], jadwal: ["Jadwal", "Rencana 8 minggu sampai SKD"], tryout: ["Skor Tryout", "Perkembangan nilai per bagian"], pelamar: ["Pelamar CPNS", "Jumlah pelamar dan submit CPNS 2026 per instansi"], referensi: ["Referensi", "Tempat latihan dan bahan belajar"] };

/* ---------- state ---------- */
let S = load();
function load() {
  let x = null; try { x = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  return Object.assign({ done: {}, min: {}, mood: {}, tryouts: [], extra: {}, ans: {} }, x && x.done ? x : {});
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (window.SKDSync) window.SKDSync.push(S); }
/* Jembatan untuk sync.js (Firebase): baca state, ganti state dari cloud tanpa memicu upload ulang. */
window.SKD = {
  get: () => S,
  replace(x) { S = Object.assign({ done: {}, min: {}, mood: {}, tryouts: [], extra: {}, ans: {} }, x); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} renderAll(); },
  toast: m => toast(m)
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
const byDate = Object.fromEntries(PLAN.map(p => [p.d, p]));
const IDX = Object.fromEntries(PLAN.map((p, i) => [p.d, i]));
const wajib = p => p.t !== "Opsional" && p.t !== "Istirahat";
const focusDay = () => byDate[TODAY] ? TODAY : (TODAY < PLAN[0].d ? PLAN[0].d : PLAN[PLAN.length - 1].d);
const quizCache = {};
const quizFor = d => quizCache[d] || (quizCache[d] = SKDQuiz.forDay(byDate[d], IDX[d]));
function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1800); }
function catsOf(f) { if (/tryout/i.test(f)) return ["Tryout"]; const c = ["TIU", "TWK", "TKP"].filter(k => f.includes(k)); return c.length ? c : ["Lainnya"]; }
const isCorrect = (q, a) => q.points ? q.points[a] === 5 : a === q.answer;
function quizStats(d) { const qs = quizFor(d).questions; let a = 0, c = 0; qs.forEach(q => { const v = S.ans[q.id]; if (v != null) { a++; if (isCorrect(q, v)) c++; } }); return { n: qs.length, a, c }; }
function statusOf(r) { return r < 1 ? ["sl", "Sangat longgar"] : r < 3 ? ["l", "Longgar"] : r < 6 ? ["s", "Sedang"] : r < 12 ? ["k", "Ketat"] : ["sk", "Sangat ketat"]; }

function toggle(d) { if (S.done[d]) delete S.done[d]; else S.done[d] = true; save(); renderAll(); toast(S.done[d] ? "Mantap, tercatat selesai ✓" : "Tanda selesai dihapus"); }

/* ---------- router ---------- */
let view = "ringkasan";
function route() {
  const h = (location.hash || "#ringkasan").slice(1).split("/");
  view = VIEWS[h[0]] ? h[0] : "ringkasan";
  if (view === "harian" && h[1] && byDate[h[1]]) selDay = h[1];
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + view));
  document.querySelectorAll("#nav a, #bottomNav a").forEach(a => a.classList.toggle("on", a.dataset.v === view));
  $("viewTitle").textContent = VIEWS[view][0]; $("viewSub").textContent = VIEWS[view][1];
  renderAll(); window.scrollTo(0, 0);
  if (view === "pelamar" && !pelamar.loaded) loadPelamar();
}
$("bottomNav").innerHTML = $("nav").innerHTML;
window.addEventListener("hashchange", route);
const openDay = d => { location.hash = "#harian/" + d; };

/* ---------- ringkasan ---------- */
function renderTop() {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const days = Math.round((SKD - now) / 864e5);
  $("countdown").textContent = Math.max(days, 0);
  $("countdownLbl").textContent = days > 0 ? "hari lagi menuju SKD" : "SKD sudah dimulai, semangat!";
  const w = PLAN.filter(wajib), dn = w.filter(p => S.done[p.d]).length;
  $("statDone").innerHTML = `${dn}<small>/${w.length}</small>`;
  $("statBest").textContent = S.tryouts.length ? Math.max(...S.tryouts.map(total)) : "–";
  let a = 0, c = 0; PLAN.forEach(p => { const s = quizStats(p.d); a += s.a; c += s.c; });
  $("statAcc").innerHTML = a ? `${Math.round(c / a * 100)}<small>% · ${a} soal</small>` : "–";
}
function renderToday() {
  const d = focusDay(), p = byDate[d], s = quizStats(d);
  $("todayDate").textContent = (d === TODAY ? "Hari ini · " : "") + `${HARI[parse(d).getDay()]}, ${fmt(d)}`;
  const tg = $("todayType"); tg.className = "tag " + p.t; tg.textContent = p.t;
  $("todayFocus").innerHTML = esc(p.f) + (p.n ? `<span style="display:block;color:var(--orange2);font-size:13px;margin-top:6px">${esc(p.n)}</span>` : "");
  $("todayExtras").innerHTML = (S.extra[d] || []).map(e => `<div class="${e.done ? "on" : ""}">${e.done ? "✓" : "•"} ${esc(e.text)}</div>`).join("");
  $("todayQuiz").textContent = s.n ? `${s.c} benar · ${s.a}/${s.n} dijawab` : "–";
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
function insightText(T) {
  if (!T.length) return "Skor aman untuk formasi incaranmu sekitar <b>337</b>, idealnya <b>350+</b>. Tiap bagian juga harus lolos ambang batasnya sendiri.";
  const last = T[T.length - 1], diff = total(last) - total(T[0]);
  const weak = [["TWK", "twk"], ["TIU", "tiu"], ["TKP", "tkp"]].map(([n, k]) => ({ n, gap: (+last[k] || 0) - PASS[k] })).sort((a, b) => a.gap - b.gap)[0];
  let m = T.length > 1 ? `Skor ${diff >= 0 ? "naik" : "turun"} <b>${diff >= 0 ? "+" : ""}${diff}</b> sejak tryout pertama. ` : `Skor awalmu <b>${total(last)}</b>. `;
  return m + (weak.gap < 0 ? `Bagian <b>${weak.n}</b> masih <b>${-weak.gap} poin</b> di bawah ambang batas, prioritaskan ini.` : total(last) >= TARGET ? "Semua bagian lolos dan total sudah di atas target. Pertahankan!" : `Semua bagian sudah lolos ambang batas. Kejar total ke <b>${TARGET}+</b>.`);
}
function renderChart(boxId, insId, H) {
  const T = [...S.tryouts].sort((a, b) => a.date.localeCompare(b.date)), box = $(boxId);
  const W = Math.max(Math.floor(box.clientWidth || box.parentElement.clientWidth - 52), 260);
  box.innerHTML = T.length ? `<div class="chartbox ${H > 260 ? "tall" : ""}">${chartSVG(T, H, W)}</div>` : `<div class="empty"><div><b>Belum ada skor tryout</b><span class="sub">Tryout pertama dijadwalkan ${fmt(PLAN[0].d)}. Tekan "+ Catat skor tryout".</span></div></div>`;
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
const pelamar = { data: PELAMAR_SNAPSHOT, loaded: false, sort: { k: "pelamar", dir: -1 } };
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
function rows() { return pelamar.data.rows.map(r => ({ ...r, rasio: r.rasio ?? (r.submit / r.kebutuhan), persenSubmit: r.persenSubmit ?? Math.round(r.submit / r.pelamar * 100), fav: FAV.some(f => f.test(r.instansi)) })); }
function renderPelamarMini() {
  const R = rows(), favs = R.filter(r => r.fav), maxR = Math.max(...R.map(r => r.rasio));
  $("pelamarMini").innerHTML = `<div class="pm">${favs.map(r => { const [c, l] = statusOf(r.rasio); return `<div class="pmr fav"><div class="nm">${esc(r.instansi)}<small>${nf(r.submit)} submit · ${nf(r.kebutuhan)} kebutuhan · rasio ${r.rasio.toFixed(1).replace(".", ",")} : 1</small></div><span class="st ${c}">${l}</span><div class="bar"><i style="width:${Math.min(r.rasio / Math.max(maxR, 1) * 100, 100)}%;background:${c === "sk" ? "var(--red)" : c === "k" ? "var(--orange)" : c === "s" ? "var(--yellow)" : "var(--green)"}"></i></div></div>`; }).join("")}</div><p class="sub small" style="margin-top:12px">${pelamar.data.snapshot ? "Data tersimpan · " : ""}per ${esc(pelamar.data.asOf || "–")}</p>`;
}
function renderPelamar() {
  const D = pelamar.data, R = rows(), { k, dir } = pelamar.sort;
  R.sort((a, b) => (typeof a[k] === "string" ? a[k].localeCompare(b[k]) : a[k] - b[k]) * dir);
  const tp = D.totalPelamar ?? R.reduce((s, r) => s + r.pelamar, 0), ts = D.totalSubmit ?? R.reduce((s, r) => s + r.submit, 0);
  $("pTot").textContent = nf(tp); $("pSub").textContent = nf(ts); $("pHold").textContent = nf(tp - ts);
  $("pSubPct").textContent = Math.round(ts / tp * 100) + "% pelamar sudah submit";
  $("pAsOf").textContent = (D.snapshot ? "Data tersimpan · " : "Terbaru · ") + (D.asOf || "–");
  const cols = [["no", "#"], ["instansi", "Instansi"], ["kebutuhan", "Kebutuhan"], ["pelamar", "Pelamar"], ["submit", "Submit"], ["persenSubmit", "% Submit"], ["rasio", "Ketatnya"]];
  $("pTable").innerHTML = `<table><thead><tr>${cols.map(([c, l]) => `<th data-k="${c === "no" ? "pelamar" : c}">${l}${k === c ? (dir < 0 ? " ↓" : " ↑") : ""}</th>`).join("")}</tr></thead><tbody>${R.map((r, i) => { const [c, l] = statusOf(r.rasio); return `<tr class="${r.fav ? "fav" : ""}"><td>${i + 1}</td><td>${esc(r.instansi)}</td><td>${nf(r.kebutuhan)}</td><td>${nf(r.pelamar)}</td><td>${nf(r.submit)}</td><td>${r.persenSubmit}%<span class="sbar"><i style="width:${r.persenSubmit}%"></i></span></td><td><span class="st ${c}">${l} ${r.rasio.toFixed(1).replace(".", ",")} : 1</span></td></tr>`; }).join("")}</tbody></table>`;
  $("pTable").querySelectorAll("th").forEach(th => th.onclick = () => { const nk = th.dataset.k; pelamar.sort = { k: nk, dir: pelamar.sort.k === nk ? -pelamar.sort.dir : (nk === "instansi" ? 1 : -1) }; renderPelamar(); });
}
$("pRefresh").onclick = () => loadPelamar(true);

/* ---------- belajar harian ---------- */
let selDay = focusDay(), qFilter = "Semua";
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
function renderHarian() {
  const p = byDate[selDay], i = IDX[selDay];
  $("dTitle").textContent = fmtL(selDay); $("dSub").textContent = `Hari ke-${i + 1} dari ${PLAN.length} · Fase ${p.p}${selDay === TODAY ? " · hari ini" : ""}`;
  $("dPrev").disabled = i === 0; $("dNext").disabled = i === PLAN.length - 1;
  $("dPrev").style.opacity = i === 0 ? .3 : 1; $("dNext").style.opacity = i === PLAN.length - 1 ? .3 : 1;
  const tg = $("dType"); tg.className = "tag " + p.t; tg.textContent = p.t;
  const ck = `<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>`;
  $("dMain").className = "task main-task" + (S.done[selDay] ? " on" : "");
  $("dMain").innerHTML = `<button class="cb ${S.done[selDay] ? "on" : ""}" id="mainCb">${ck}</button><div class="tx"><span>${esc(p.f)}</span><small>Kegiatan utama · ${S.min[selDay] ?? p.m} menit</small>${p.n ? `<small class="note">${esc(p.n)}</small>` : ""}</div>`;
  $("mainCb").onclick = () => { if (!S.done[selDay] && p.t === "Tryout") { S.done[selDay] = true; save(); renderAll(); openModal(selDay); } else toggle(selDay); };
  const ex = S.extra[selDay] || [];
  $("dExtras").innerHTML = ex.map((e, k) => `<div class="task ${e.done ? "on" : ""}"><button class="cb ${e.done ? "on" : ""}" data-k="${k}">${ck}</button><div class="tx"><span>${esc(e.text)}</span><small><span class="tag Tambahan" style="padding:2px 8px">Tambahan</span>${e.min ? " · " + e.min + " menit" : ""}</small></div><button class="del" data-del="${k}" aria-label="Hapus">×</button></div>`).join("");
  $("dExtras").querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const e = S.extra[selDay][+b.dataset.k]; e.done = !e.done; save(); renderAll(); });
  $("dExtras").querySelectorAll("[data-del]").forEach(b => b.onclick = () => { S.extra[selDay].splice(+b.dataset.del, 1); if (!S.extra[selDay].length) delete S.extra[selDay]; save(); renderAll(); toast("Kegiatan dihapus"); });
  const r = $("minRange"), v = S.min[selDay] ?? p.m; r.value = v; $("minLbl").textContent = v + " mnt";
  r.oninput = () => { $("minLbl").textContent = r.value + " mnt"; };
  r.onchange = () => { S.min[selDay] = +r.value; save(); renderAll(); };
  $("dRefs").innerHTML = refsFor(p).map(([t, u, d]) => `<a class="ref" href="${esc(u)}" target="_blank" rel="noopener"><span class="ri"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg></span><span><b>${esc(t)}</b><span>${esc(d)}</span><span class="host">${esc(new URL(u).hostname)}</span></span></a>`).join("");
  renderQuiz(p);
}
function renderQuiz(p) {
  const qz = quizFor(p.d);
  let qs = qz.questions.slice();
  const review = (/Buku kesalahan|ganti sesi|ringan/.test(p.f)) ? reviewQuestions(p.d) : [];
  qs = review.concat(qs);
  const s = quizStats(p.d);
  $("qScore").textContent = qs.length ? `${s.c} benar · ${s.a}/${s.n}` : "–";
  $("qTopics").innerHTML = p.t === "Istirahat" ? "Hari ini istirahat. Tidak ada latihan soal." : `${p.t === "Tryout" ? "Hari tryout: kerjakan tryout lengkap di situs tryout, lalu 6 soal pemanasan ini kalau sempat. " : ""}Topik: <b class="w">${esc(qz.topics.join(", "))}</b>${review.length ? ` · plus <b class="w">${review.length} soal yang pernah salah</b>` : ""}. Tingkat kesulitan naik tiap fase.`;
  const tabs = ["Semua", "TIU", "TWK", "TKP", "Belum dijawab", "Salah"];
  $("qFilter").innerHTML = qs.length ? tabs.map(t => `<button class="${qFilter === t ? "on" : ""}">${t}</button>`).join("") : "";
  $("qFilter").querySelectorAll("button").forEach(b => b.onclick = () => { qFilter = b.textContent; renderQuiz(p); });
  const vis = qs.filter(q => { const a = S.ans[q.id]; return qFilter === "Semua" || q.group === qFilter || (qFilter === "Belum dijawab" && a == null) || (qFilter === "Salah" && a != null && !isCorrect(q, a)); });
  const L = "ABCDE";
  $("quiz").innerHTML = (vis.length ? `<div class="quiz">${vis.map(q => {
    const a = S.ans[q.id], done = a != null, n = qs.indexOf(q) + 1;
    return `<div class="q" data-id="${esc(q.id)}"><div class="qh"><span class="tag ${q.group === "TKP" ? "Tryout" : q.group === "TWK" ? "Istirahat" : "Belajar"}">${q.group} · ${esc(q.topicLabel)}</span><span class="lv ${q.level}">${q.level}</span>${q.review ? `<span class="lv sulit">ulang · ${q.review}</span>` : ""}<span class="qn">No. ${n}</span></div>
      <p class="qt">${esc(q.q)}</p><div class="opts">${q.options.map((o, k) => {
        let cls = ""; if (done) { if (q.points) cls = q.points[k] === 5 ? "right" : k === a ? "wrong" : ""; else cls = k === q.answer ? "right" : k === a ? "wrong" : ""; }
        return `<button class="opt ${cls}" data-k="${k}" ${done ? "disabled" : ""}><span class="ol">${L[k]}</span><span>${esc(o)}</span>${done && q.points ? `<span class="pt">${q.points[k]} poin</span>` : ""}</button>`;
      }).join("")}</div>${done ? `<div class="exp"><b>${isCorrect(q, a) ? (q.points ? "Nilai maksimal (5)." : "Benar!") : q.points ? `Kamu dapat ${q.points[a]} poin.` : "Belum tepat."}</b> ${esc(q.exp)}</div>` : ""}</div>`;
  }).join("")}</div>` : `<div class="empty"><div><b>${qs.length ? "Tidak ada soal di filter ini" : "Tidak ada latihan untuk hari ini"}</b><span class="sub">${qs.length ? "Coba filter lain." : "Istirahat juga bagian dari strategi."}</span></div></div>`)
    + (s.a ? `<button class="btn qreset" id="qReset">Ulangi latihan hari ini</button>` : "");
  $("quiz").querySelectorAll(".q").forEach(el => el.querySelectorAll(".opt:not([disabled])").forEach(b => b.onclick = () => { S.ans[el.dataset.id] = +b.dataset.k; save(); renderQuiz(p); renderTop(); }));
  if ($("qReset")) $("qReset").onclick = () => { if (!confirm("Hapus jawaban latihan hari ini?")) return; qs.forEach(q => delete S.ans[q.id]); save(); renderAll(); };
}
$("dPrev").onclick = () => { const i = IDX[selDay]; if (i > 0) openDay(PLAN[i - 1].d); };
$("dNext").onclick = () => { const i = IDX[selDay]; if (i < PLAN.length - 1) openDay(PLAN[i + 1].d); };
$("addForm").onsubmit = e => {
  e.preventDefault(); const t = $("addText").value.trim(); if (!t) return;
  (S.extra[selDay] = S.extra[selDay] || []).push({ text: t, min: Math.min(+$("addMin").value || 0, 600), done: false });
  $("addText").value = ""; $("addMin").value = ""; save(); renderAll(); toast("Kegiatan ditambahkan");
};

/* ---------- jadwal ---------- */
let wkOff = 0, filter = "all";
function renderWeek() {
  const f = parse(focusDay()), mon = new Date(f); mon.setDate(f.getDate() - ((f.getDay() + 6) % 7) + 7 * wkOff);
  let h = "";
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon); d.setDate(mon.getDate() + i); const s = iso(d), p = byDate[s], ex = (S.extra[s] || []).length;
    h += `<div class="wd ${s === TODAY ? "today" : ""}" data-d="${p ? s : ""}"><div class="n"><b>${d.getDate()}</b><span>${HARI[d.getDay()]}</span></div>${p ? `<span class="tag ${p.t}" style="align-self:flex-start">${p.t}</span><p>${esc(p.f)}</p><span class="chk">${S.done[s] ? "✓ Selesai" : ""}${ex ? ` · +${ex} kegiatan` : ""}</span>` : "<p>–</p>"}</div>`;
  }
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  $("wkLabel").textContent = `${mon.getDate()} ${BULAN[mon.getMonth()]} – ${sun.getDate()} ${BULAN[sun.getMonth()]}`;
  $("week").innerHTML = h; $("week").querySelectorAll(".wd").forEach(x => { if (x.dataset.d) x.onclick = () => openDay(x.dataset.d); });
}
$("wkPrev").onclick = () => { wkOff--; renderWeek(); };
$("wkNext").onclick = () => { wkOff++; renderWeek(); };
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

/* ---------- tryout list ---------- */
function renderTryList() {
  const T = S.tryouts.map((t, i) => ({ ...t, i })).sort((a, b) => b.date.localeCompare(a.date));
  const c = (v, k) => `<span class="${v >= PASS[k] ? "ok" : "no"}">${v}</span>`;
  $("tryList").innerHTML = T.length ? `<div class="tl h"><span>Tanggal</span><span>TWK</span><span>TIU</span><span>TKP</span><span>Total</span><span></span></div>` + T.map(t => `<div class="tl"><span>${fmt(t.date)}</span>${c(t.twk, "twk")}${c(t.tiu, "tiu")}${c(t.tkp, "tkp")}<b style="font-weight:500">${total(t)}</b><button class="mini" data-i="${t.i}">Ubah</button></div>`).join("") : `<p class="sub">Belum ada tryout tercatat.</p>`;
  $("tryList").querySelectorAll("[data-i]").forEach(b => b.onclick = () => openModal(null, +b.dataset.i));
}

/* ---------- referensi ---------- */
function renderRefs() {
  const titles = { umum: "Tryout & simulasi", TWK: "TWK", TIU: "TIU", TKP: "TKP", SKB: "SKB Pranata Komputer" };
  $("refGrid").innerHTML = Object.keys(REFS).map(k => `<div class="card" style="grid-column:span ${k === "umum" ? 12 : 6}"><div class="chead"><h2><span class="dots"></span>${titles[k]}</h2></div><div class="refs">${REFS[k].map(([t, u, d]) => `<a class="ref" href="${esc(u)}" target="_blank" rel="noopener"><span class="ri"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg></span><span><b>${esc(t)}</b><span>${esc(d)}</span><span class="host">${esc(new URL(u).hostname)}</span></span></a>`).join("")}</div></div>`).join("")
    + `<div class="card" style="grid-column:span 12"><div class="chead"><h2><span class="dots"></span>Backup progres</h2></div><p class="sub">Progres tersimpan di browser ini saja. Simpan backup sebelum ganti HP/laptop, lalu pulihkan di perangkat baru.</p><div class="row2" style="max-width:420px"><button class="btn" onclick="document.getElementById('btnExport').click()">Simpan backup</button><button class="btn" onclick="document.getElementById('btnImport').click()">Pulihkan backup</button></div></div>`
    + `<div class="card" style="grid-column:span 12"><div class="chead"><h2><span class="dots"></span>Cara pakai latihan soal</h2></div><p class="sub">Setiap tanggal punya 10 soal sesuai topik jadwal (5 soal di hari tryout dan weekend). Soal hitungan dibuat otomatis dengan angka berbeda tiap hari, soal TWK, verbal, logika, dan TKP diambil dari bank soal. Tingkat kesulitan: fase 1 lebih banyak mudah, fase 3–4 lebih banyak sulit. Di hari "buku kesalahan" dan weekend, soal yang pernah kamu jawab salah muncul lagi. Soal ini untuk latihan dan bukan soal resmi, jadi tetap kerjakan tryout lengkap di situs tryout.</p></div>`;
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
$("tDel").onclick = () => { if (editIdx == null || !confirm("Hapus skor tryout ini?")) return; S.tryouts.splice(editIdx, 1); save(); M.classList.remove("open"); renderAll(); toast("Skor dihapus"); };

/* ---------- backup ---------- */
$("btnExport").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" })); a.download = `backup-skd-${TODAY}.json`; a.click(); toast("Backup diunduh"); };
$("btnImport").onclick = () => $("fileImport").click();
$("fileImport").onchange = e => {
  const f = e.target.files[0]; if (!f) return; const r = new FileReader();
  r.onload = () => { try { const x = JSON.parse(r.result); if (!x.done) throw 0; S = Object.assign({ done: {}, min: {}, mood: {}, tryouts: [], extra: {}, ans: {} }, x); save(); renderAll(); toast("Backup dipulihkan"); } catch (err) { toast("File backup tidak valid"); } };
  r.readAsText(f); e.target.value = "";
};

function renderAll() {
  if (view === "ringkasan") { renderTop(); renderToday(); renderChart("chartMini", "insightMini", 250); renderHeat(); renderPelamarMini(); renderTime(); renderMood(); renderMile(); }
  else if (view === "harian") renderHarian();
  else if (view === "jadwal") { renderWeek(); renderPlan(); }
  else if (view === "tryout") { renderChart("chartFull", "insightFull", 320); renderTryList(); }
  else if (view === "pelamar") renderPelamar();
  else if (view === "referensi") renderRefs();
}
let rsz; window.addEventListener("resize", () => { clearTimeout(rsz); rsz = setTimeout(() => { if (view === "ringkasan") renderChart("chartMini", "insightMini", 250); else if (view === "tryout") renderChart("chartFull", "insightFull", 320); }, 150); });
route();
if (!pelamar.loaded) loadPelamar();
})();
