/* Pembuat jadwal belajar otomatis dari profil pengguna + data pilihan (instansi, jenis formasi). */
(function (root) {
  "use strict";

  /* Ambang batas SKD 2026 (KepmenPANRB 674/2026). Umum: per bagian. Jalur khusus: TIU + total. */
  const FORMASI = {
    umum: { label: "Umum", pass: { twk: 65, tiu: 80, tkp: 166 }, total: null },
    cumlaude: { label: "Lulusan terbaik (cum laude)", pass: { tiu: 85 }, total: 311 },
    diaspora: { label: "Diaspora", pass: { tiu: 85 }, total: 311 },
    disabilitas: { label: "Penyandang disabilitas", pass: { tiu: 60 }, total: 286 },
    papua: { label: "Putra/putri Papua", pass: { tiu: 60 }, total: 286 }
  };

  /* Topik belajar per bagian. Kata kuncinya dibaca quiz.js untuk memilih soal latihan. */
  const TOPIK = {
    TIU: ["TIU hitung: pecahan & persen", "TIU hitung: perbandingan & deret angka", "TIU logika: silogisme & logika analitis", "TIU hitung: soal cerita & perbandingan senilai/berbalik", "TIU hitung: kecepatan & untung-rugi", "TIU verbal: sinonim, antonim, analogi", "TIU hitung: soal campuran"],
    TWK: ["TWK: Pancasila & UUD 1945", "TWK: amandemen UUD & lembaga negara", "TWK: sejarah & NKRI", "TWK: Bhinneka, bela negara, integritas"],
    TKP: ["TKP: pelayanan publik & jejaring kerja", "TKP: profesionalisme & teknologi informasi", "TKP: sosial budaya & anti-radikalisme"]
  };
  const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parse = s => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const round5 = n => Math.max(30, Math.round(n / 5) * 5);

  /* Bagian terlemah: pilihan pengguna, atau dihitung dari skor tryout pertama (persen dari ambang/maksimal). */
  function weakest(p) {
    if (p.weak && p.weak !== "auto") return p.weak;
    const t = p.firstTryout;
    if (t && (t.twk || t.tiu || t.tkp)) {
      const ref = { twk: 65, tiu: 80, tkp: 166 };
      const gap = [["TWK", (t.twk || 0) / ref.twk], ["TIU", (t.tiu || 0) / ref.tiu], ["TKP", (t.tkp || 0) / ref.tkp]].sort((a, b) => a[1] - b[1]);
      return gap[0][0];
    }
    return "TIU";
  }

  function defaults(today) {
    return { nama: "", instansi: "", jabatan: "", lokasi: "", formasi: "umum", target: 350, skdDate: "2027-02-02", startDate: today, minutes: 120, weekend: "opsional", tryoutDay: 5, weak: "auto", sudahSubmit: false, firstTryout: null };
  }

  function build(profile, todayIso) {
    const p = Object.assign(defaults(todayIso), profile || {});
    const start = p.startDate, skd = p.skdDate > start ? p.skdDate : addDays(start, 14);
    const last = addDays(skd, -1), total = Math.max(diff(start, last) + 1, 2);
    const weak = weakest(p), others = ["TIU", "TWK", "TKP"].filter(x => x !== weak);
    const cycle = [weak, others[0], weak, others[1]]; /* bagian terlemah dapat separuh sesi belajar */
    const ptr = { TIU: 0, TWK: 0, TKP: 0 };
    const nextTopic = sec => TOPIK[sec][ptr[sec]++ % TOPIK[sec].length];
    const phaseOf = i => { const f = i / total; return f < .25 ? "1 Fondasi" : f < .6 ? "2 Penguatan" : (total - i) <= Math.max(4, Math.round(total * .1)) ? "4 Pemantapan" : "3 Simulasi"; };
    const tryDay = +p.tryoutDay, tryDay2 = ((tryDay + 3) % 7) || 2; /* tryout kedua di fase simulasi */
    const full = +p.minutes || 120, light = round5(full * .75);
    const admin = {};
    if (!p.sudahSubmit && start <= "2026-12-20") {
      const submit = start <= "2026-12-16" ? "2026-12-16" : addDays(start, 1);
      if (addDays(start, 1) < submit) admin[addDays(start, 1)] = ["siapkan transkrip + akreditasi jadi 1 PDF", "Dokumen SSCASN"];
      if (addDays(start, 2) < submit) admin[addDays(start, 2)] = ["beli meterai Rp10.000", "Dokumen SSCASN"];
      admin[submit] = ["SUBMIT SSCASN: unduh surat lamaran, meterai, scan, unggah, simpan bukti", "Batas aman submit (tutup 21 Des)"];
    }
    const libur = { "2026-12-25": "Libur Natal", "2027-01-01": "Libur Tahun Baru" };
    const plan = []; let k = 0, lastTryoutDone = false;

    for (let i = 0; i < total; i++) {
      const d = addDays(start, i), dow = parse(d).getDay(), ph = phaseOf(i);
      let f, t, m, n = null;
      if (d === last) { f = "H-1: jangan belajar berat. Cek kartu ujian, lokasi, KTP, tidur cukup"; t = "Istirahat"; m = 0; n = "Cek jadwal SKD di SSCASN"; }
      else if (i === 0 && !(p.firstTryout && (p.firstTryout.tiu || p.firstTryout.twk || p.firstTryout.tkp))) { f = "Tryout diagnosis di simulasi CAT BKN (tanpa belajar dulu, cuma cari titik awal)"; t = "Tryout"; m = 110; n = "Catat skor awal"; }
      else if (ph === "4 Pemantapan") {
        if (!lastTryoutDone && diff(d, last) >= 2 && (p.weekend !== "libur" || (dow !== 0 && dow !== 6))) { f = "Tryout terakhir 110 soal / 100 mnt"; t = "Tryout"; m = 110; n = `Target ≥ ${p.target}`; lastTryoutDone = true; }
        else if (dow === 0 || dow === 6) { f = "Opsional: istirahat atau ulang catatan ringan"; t = "Opsional"; m = 30; }
        else { f = `Buku kesalahan ${weak} + latihan ringan`; t = "Belajar"; m = light; }
      }
      else if (libur[d]) { f = `${libur[d]}: opsional 30 mnt buku kesalahan`; t = "Opsional"; m = 30; }
      else if (i >= 4 && (dow === tryDay || (ph === "3 Simulasi" && dow === tryDay2 && dow !== 0 && dow !== 6))) { f = "Tryout lengkap 110 soal / 100 mnt + cek pembahasan"; t = "Tryout"; m = 110; }
      else if (dow === 0 || dow === 6) {
        if (p.weekend === "libur") { f = "Libur belajar"; t = "Istirahat"; m = 0; }
        else if (p.weekend === "aktif") { f = `${nextTopic(weak)} · buku kesalahan`; t = "Belajar"; m = light; }
        else { f = "Opsional: ganti sesi yang bolos, atau 30–45 mnt buku kesalahan"; t = "Opsional"; m = 45; }
      }
      else if (ph === "3 Simulasi" && k % 4 === 3) { f = "Buku kesalahan: ulang tipe soal paling sering salah"; t = "Belajar"; m = full; k++; }
      else {
        const sec = cycle[k++ % cycle.length];
        f = nextTopic(sec);
        if (sec !== "TKP" && k % 2 === 0) f += " · TKP 15 soal";
        t = "Belajar"; m = sec === weak ? full : light;
      }
      if (admin[d] && t !== "Istirahat") { f += " · " + admin[d][0]; n = n || admin[d][1]; }
      plan.push({ d, f, t, m, p: ph, n });
    }
    return { plan, weak, profile: p, formasi: FORMASI[p.formasi] || FORMASI.umum };
  }

  root.SKDPlan = { build, defaults, weakest, FORMASI, HARI };
})(typeof window !== "undefined" ? window : globalThis);
