// Sinkron progres antar perangkat lewat Firebase (login Google + Firestore).
// Data disimpan di dokumen users/{uid}; aturan Firestore membatasi akses hanya ke pemiliknya.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD5yS5Gcu7rkT3Zpl4bs8FdzjLRc7NDdSE",
  authDomain: "skd-dashboard-b1b64.firebaseapp.com",
  projectId: "skd-dashboard-b1b64",
  storageBucket: "skd-dashboard-b1b64.firebasestorage.app",
  messagingSenderId: "54235944286",
  appId: "1:54235944286:web:6e1c3b1ffe27d3bc642bcf"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const DEVICE = (() => { try { let d = localStorage.getItem("skd-device"); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem("skd-device", d); } return d; } catch (e) { return "x"; } })();

const btn = document.getElementById("btnSync"), lbl = document.getElementById("syncLbl"), info = document.getElementById("syncInfo");
let user = null, ref = null, unsub = null, timer = null, ready = false, lastJson = "";

/* Tombol menampilkan email; teks di sebelahnya menampilkan status sinkron. */
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const waktu = t => { const d = new Date(t || Date.now()), p = n => String(n).padStart(2, "0"); return `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}, ${p(d.getHours())}.${p(d.getMinutes())}`; };
const jam = t => "Update terakhir " + waktu(t);
function status(cls, text) {
  btn.classList.remove("on", "busy", "err"); if (cls) btn.classList.add(cls);
  lbl.textContent = user ? user.email : "Masuk dengan Google";
  btn.title = user ? "Masuk sebagai " + user.email + " · klik untuk keluar" : "Sinkron progres antar perangkat";
  info.textContent = text; info.classList.toggle("err", cls === "err");
}

/* Gabungan data lokal dan cloud saat login pertama di perangkat ini, supaya tidak ada yang hilang. */
function merge(a, b) {
  const out = { done: { ...b.done, ...a.done }, min: { ...b.min, ...a.min }, mood: { ...b.mood, ...a.mood }, ans: { ...b.ans, ...a.ans }, extra: {}, tryouts: [] };
  const seen = new Set();
  [...(b.tryouts || []), ...(a.tryouts || [])].forEach(t => { const k = `${t.date}|${t.twk}|${t.tiu}|${t.tkp}`; if (!seen.has(k)) { seen.add(k); out.tryouts.push(t); } });
  new Set([...Object.keys(b.extra || {}), ...Object.keys(a.extra || {})]).forEach(d => {
    const list = [], s = new Map();
    [...((b.extra || {})[d] || []), ...((a.extra || {})[d] || [])].forEach(e => { const k = e.text; if (s.has(k)) { if (e.done) s.get(k).done = true; } else { const c = { ...e }; s.set(k, c); list.push(c); } });
    out.extra[d] = list;
  });
  const rs = new Map(); [...(b.myrefs || []), ...(a.myrefs || [])].forEach(r => { const o = rs.get(r.id); if (!o || (r.at || 0) > (o.at || 0)) rs.set(r.id, r); });
  out.myrefs = [...rs.values()].sort((x, y) => (y.at || 0) - (x.at || 0));
  out.bk = { ...(b.bk || {}) }; Object.entries(a.bk || {}).forEach(([d, x]) => { const o = out.bk[d]; if (!o || (x.at || 0) >= (o.at || 0)) out.bk[d] = x; });
  out.tiu = { ...(b.tiu || {}) }; Object.entries(a.tiu || {}).forEach(([k, x]) => { if (!out.tiu[k] || (x && x.at || 0) >= (out.tiu[k].at || 0)) out.tiu[k] = x; });
  out.rs = Object.assign({}, b.rs || {}, a.rs || {});
  out.qt = { ...(b.qt || {}) }; Object.entries(a.qt || {}).forEach(([d, x]) => { out.qt[d] = Math.max(out.qt[d] || 0, x || 0); });
  const pa = a.profile, pb = b.profile;
  out.profile = pa && pb ? ((pa.savedAt || 0) > (pb.savedAt || 0) ? pa : pb) : (pb || pa || undefined);
  if (!out.profile) delete out.profile;
  return out;
}

async function upload(state) {
  if (!ref) return;
  const json = JSON.stringify(state);
  if (json === lastJson) return;
  status("busy", "Menyimpan…");
  try { await setDoc(ref, { json, device: DEVICE, updatedAt: Date.now() }); lastJson = json; status("on", jam()); }
  catch (e) { console.error(e); status("err", "Gagal sinkron"); }
}

window.SKDSync = { push(state) { if (!ready) return; clearTimeout(timer); timer = setTimeout(() => upload(state), 800); } };

async function start(u) {
  user = u; ref = doc(db, "users", u.uid); status("busy", "Menyinkronkan…");
  try {
    const snap = await getDoc(ref);
    const local = window.SKD.get();
    const remote = snap.exists() ? JSON.parse(snap.data().json || "{}") : null;
    const merged = remote ? merge(local, remote) : local;
    window.SKD.replace(merged);
    ready = true;
    window.SKD.onAuth && window.SKD.onAuth(u);
    await upload(merged);
    unsub = onSnapshot(ref, s => {
      if (!s.exists() || s.metadata.hasPendingWrites) return;
      const d = s.data(); if (d.device === DEVICE || d.json === lastJson) return;
      lastJson = d.json; window.SKD.replace(JSON.parse(d.json));
      status("on", jam(d.updatedAt)); window.SKD.toast("Progres diperbarui dari perangkat lain");
    }, e => { console.error(e); status("err", "Gagal sinkron"); });
    status("on", jam());
  } catch (e) {
    console.error(e); ready = false; window.SKD.onAuth && window.SKD.onAuth(u);
    status("err", e.code === "permission-denied" ? "Akses ditolak (cek Rules)" : "Gagal sinkron");
  }
}
function stop() { ready = false; if (unsub) unsub(); unsub = null; ref = null; user = null; lastJson = ""; status("", ""); window.SKD.onAuth && window.SKD.onAuth(null); }

btn.onclick = async () => {
  if (user) {
    const ok = await window.SKD.ask({ title: "Apakah anda ingin keluar?", body: `<b class="w">${String(user.email).replace(/[<>&"]/g, "")}</b><br>Data tetap tersimpan di perangkat ini dan di cloud.`, ok: "Keluar" });
    if (ok) { await signOut(auth); window.SKD.toast("Kamu sudah keluar"); }
    return;
  }
  const provider = new GoogleAuthProvider();
  try { await signInWithPopup(auth, provider); }
  catch (e) {
    if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") return signInWithRedirect(auth, provider);
    if (e.code === "auth/unauthorized-domain") { status("err", "Domain belum diizinkan"); window.SKD.ask({ title: "Domain belum diizinkan", body: "Domain ini belum didaftarkan di Firebase → Authentication → Settings → Authorized domains.", ok: "Mengerti", cancel: null }); return; }
    if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") { console.error(e); status("err", "Gagal masuk"); window.SKD.loginError && window.SKD.loginError("Gagal masuk. Coba lagi."); }
    else window.SKD.loginError && window.SKD.loginError("Login belum selesai. Coba lagi.");
  }
};

getRedirectResult(auth).catch(e => console.error(e));
onAuthStateChanged(auth, u => { if (u) start(u); else stop(); });
