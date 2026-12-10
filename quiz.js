/* Bank soal + generator soal hitungan (v2). Semua soal dibuat untuk latihan, bukan soal resmi SKD. */
(function (root) {
  "use strict";

  /* ---------- RNG deterministik (soal sama untuk tanggal yang sama) ---------- */
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  function shuffle(r, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const fmtN = n => Number.isInteger(n) ? n.toLocaleString("id-ID") : n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
  const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);

  /* Susun 5 pilihan dari jawaban benar + pengecoh, acak urutannya. */
  function build(r, q, correct, distractors, exp, level, topic, show = fmtN) {
    const seen = new Set([String(correct)]); const opts = [correct];
    for (const d of distractors) { if (opts.length >= 5) break; if (d === undefined || d === null || Number.isNaN(d)) continue; const k = String(d); if (!seen.has(k) && !(typeof d === "number" && d < 0)) { seen.add(k); opts.push(d); } }
    let bump = 1; while (opts.length < 5 && typeof correct === "number") { const d = correct + bump * (bump % 2 ? 1 : -1) * Math.max(1, Math.round(Math.abs(correct) * 0.07)); bump++; const k = String(d); if (!seen.has(k) && d >= 0) { seen.add(k); opts.push(d); } if (bump > 40) break; }
    const order = shuffle(r, opts.map((v, i) => i));
    return { topic, level, q, options: order.map(i => show(opts[i])), answer: order.indexOf(0), exp };
  }

  /* ---------- Generator soal hitungan (TIU numerik) ---------- */
  const GEN = {
    persen(r, level) {
      if (level === "mudah") {
        const p = pick(r, [10, 15, 20, 25, 30, 40, 75]), y = ri(r, 4, 40) * 20, c = p * y / 100;
        return build(r, `Berapakah ${p}% dari ${fmtN(y)}?`, c, [c * 2, c / 2, c + y / 10, y - c, p * y / 10], `${p}% × ${fmtN(y)} = ${p}/100 × ${fmtN(y)} = ${fmtN(c)}.`, level, "persen");
      }
      if (level === "sedang") {
        const price = ri(r, 8, 40) * 25000, d = pick(r, [10, 15, 20, 25, 30]), after = price * (100 - d) / 100;
        return build(r, `Harga sepatu ${rp(price)} mendapat diskon ${d}%. Berapa harga yang harus dibayar?`, after, [price * d / 100, after + price * 0.05, price - d * 1000, after - price * 0.05], `Diskon = ${d}% × ${rp(price)} = ${rp(price * d / 100)}. Harga bayar = ${rp(price)} − ${rp(price * d / 100)} = ${rp(after)}.`, level, "persen", rp);
      }
      const d1 = pick(r, [20, 25, 30, 40]), d2 = pick(r, [10, 20, 25]), tot = 100 - (100 - d1) * (100 - d2) / 100;
      return build(r, `Sebuah toko memberi diskon ${d1}% lalu diskon tambahan ${d2}% dari harga setelah diskon pertama. Total potongan setara dengan diskon berapa persen dari harga awal?`, tot, [d1 + d2, d1 + d2 - 5, tot - 4, tot + 3, d1 * d2 / 10], `Sisa harga = ${100 - d1}% × ${100 - d2}% = ${fmtN((100 - d1) * (100 - d2) / 100)}%. Total potongan = 100% − ${fmtN((100 - d1) * (100 - d2) / 100)}% = ${fmtN(tot)}%. Diskon bertingkat tidak boleh langsung dijumlahkan.`, level, "persen", v => fmtN(v) + "%");
    },
    pecahan(r, level) {
      const show = ([n, d]) => d === 1 ? String(n) : `${n}/${d}`;
      const simp = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };
      if (level === "mudah") {
        const k = pick(r, [4, 8, 12, 20]), x = ri(r, 2, 12) * k, a = pick(r, [[1, 4], [3, 4], [1, 2], [2, 5]]);
        const c = x * a[0] / a[1];
        return build(r, `Nilai dari ${a[0]}/${a[1]} × ${x} adalah ...`, c, [c + a[0], x / a[0], c * 2, x - c, c - a[1]], `${a[0]}/${a[1]} × ${x} = ${a[0] * x}/${a[1]} = ${fmtN(c)}.`, level, "pecahan");
      }
      if (level === "sedang") {
        const a = ri(r, 1, 4), b = pick(r, [3, 5, 6, 8]), c = ri(r, 1, 3), d = pick(r, [4, 6, 9, 10]);
        if (gcd(a, b) !== 1 || gcd(c, d) !== 1 || a >= b || c >= d) return GEN.pecahan(r, level);
        const [n, m] = simp(a * d + c * b, b * d);
        const ds = [[a + c, b + d], simp(a * c, b * d), simp(a * d + c * b + b, b * d), simp(Math.abs(a * d - c * b) || 1, b * d), [a + c, b * d]].map(show);
        return build(r, `Hasil dari ${a}/${b} + ${c}/${d} adalah ...`, show([n, m]), ds, `Samakan penyebut: ${a}/${b} + ${c}/${d} = ${a * d}/${b * d} + ${c * b}/${b * d} = ${a * d + c * b}/${b * d} = ${show([n, m])}.`, level, "pecahan", v => v);
      }
      const x = pick(r, [0.25, 0.75, 0.125, 0.4]), y = ri(r, 4, 16) * 8, f = pick(r, [[2, 3], [3, 8], [5, 6]]), z = f[1] * ri(r, 3, 9);
      const c = x * y + f[0] / f[1] * z;
      return build(r, `Nilai dari ${String(x).replace(".", ",")} × ${y} + ${f[0]}/${f[1]} × ${z} adalah ...`, c, [c + f[0], x * y * 2, c - x * y / 2, f[0] * z, c + 10], `${String(x).replace(".", ",")} × ${y} = ${fmtN(x * y)}; ${f[0]}/${f[1]} × ${z} = ${fmtN(f[0] / f[1] * z)}. Jumlah = ${fmtN(c)}. Tips: ubah desimal ke pecahan (0,25 = 1/4; 0,125 = 1/8).`, level, "pecahan");
    },
    deret(r, level) {
      if (level === "mudah") {
        const a = ri(r, 2, 20), d = ri(r, 3, 9), s = [0, 1, 2, 3, 4].map(i => a + i * d), c = a + 5 * d;
        return build(r, `Lanjutkan deret: ${s.join(", ")}, ...`, c, [c + d, c - 1, c + 2, a * 5], `Setiap suku bertambah ${d}. Jadi ${s[4]} + ${d} = ${c}.`, level, "deret");
      }
      if (level === "sedang") {
        const a = ri(r, 1, 10), d = ri(r, 2, 5), inc = ri(r, 1, 3); const s = [a]; let step = d;
        for (let i = 0; i < 4; i++) { s.push(s[i] + step); step += inc; }
        const c = s[4] + step;
        return build(r, `Lanjutkan deret: ${s.join(", ")}, ...`, c, [c + inc, c - inc, s[4] + step - inc, c + 2 * inc, s[4] * 2], `Selisihnya ${d}, ${d + inc}, ${d + 2 * inc}, ${d + 3 * inc} (naik ${inc} tiap langkah). Selisih berikutnya ${step}, jadi ${s[4]} + ${step} = ${c}.`, level, "deret");
      }
      if (r() < 0.5) {
        const a = ri(r, 2, 6), b = ri(r, 20, 40), da = ri(r, 2, 5), db = ri(r, 2, 4);
        const s = [a, b, a + da, b - db, a + 2 * da, b - 2 * db], c = a + 3 * da;
        return build(r, `Lanjutkan deret: ${s.join(", ")}, ...`, c, [b - 3 * db, c + da, c - 1, a + 4 * da, c + db], `Deret ini dua deret yang bergantian. Suku ganjil: ${a}, ${a + da}, ${a + 2 * da} (+${da}). Suku genap: ${b}, ${b - db}, ${b - 2 * db} (−${db}). Berikutnya suku ganjil: ${a + 2 * da} + ${da} = ${c}.`, level, "deret");
      }
      const a = ri(r, 1, 5), m = 2, k = ri(r, 1, 3); const s = [a];
      for (let i = 0; i < 4; i++) s.push(s[i] * m + k);
      const c = s[4] * m + k;
      return build(r, `Lanjutkan deret: ${s.join(", ")}, ...`, c, [s[4] * 2, c + k, c - 2 * k, s[4] + s[3], c + 1], `Polanya: kalikan 2 lalu tambah ${k}. ${s[4]} × 2 + ${k} = ${c}.`, level, "deret");
    },
    perbandingan(r, level) {
      if (level === "mudah") {
        const a = ri(r, 2, 5), b = ri(r, 2, 7) === a ? a + 1 : ri(r, 2, 7), unit = ri(r, 3, 12) * 5, tot = (a + b) * unit;
        return build(r, `Perbandingan kelereng Adi dan Budi adalah ${a} : ${b}. Jika jumlah kelereng mereka ${tot}, berapa kelereng Budi?`, b * unit, [a * unit, tot / 2, b * unit + unit, tot - a, b * a * 5], `Satu bagian = ${tot} ÷ (${a} + ${b}) = ${unit}. Kelereng Budi = ${b} × ${unit} = ${b * unit}.`, level, "perbandingan");
      }
      if (level === "sedang") {
        const km = pick(r, [12, 14, 15, 16]), l1 = ri(r, 3, 6), l2 = l1 + ri(r, 2, 6);
        return build(r, `Sebuah motor menghabiskan ${l1} liter bensin untuk menempuh ${km * l1} km. Berapa km yang dapat ditempuh dengan ${l2} liter?`, km * l2, [km * l2 + km, km * l1 + l2, km * (l2 - 1), km * l2 - 2 * km], `Perbandingan senilai: 1 liter = ${km * l1} ÷ ${l1} = ${km} km. ${l2} liter = ${l2} × ${km} = ${km * l2} km.`, level, "perbandingan");
      }
      const w1 = pick(r, [6, 8, 9, 10, 12]), d1 = pick(r, [12, 15, 18, 20, 24]), add = pick(r, [2, 3, 4, 6]), w2 = w1 + add;
      const total = w1 * d1; if (total % w2 !== 0) return GEN.perbandingan(r, level);
      const d2 = total / w2;
      return build(r, `Sebuah proyek dikerjakan ${w1} pekerja selesai dalam ${d1} hari. Jika pekerjanya ditambah ${add} orang (kemampuan sama), proyek selesai dalam ... hari.`, d2, [d1 - add, d1 + add, Math.round(d1 * w2 / w1), d2 + 2, d2 - 1], `Perbandingan berbalik nilai: ${w1} × ${d1} = ${w2} × x, jadi x = ${total} ÷ ${w2} = ${d2} hari. Makin banyak pekerja, makin sedikit hari.`, level, "perbandingan");
    },
    pekerjaan(r, level) {
      const pairs = level === "mudah" ? [[4, 12], [6, 12], [3, 6], [10, 15]] : level === "sedang" ? [[6, 12], [12, 24], [10, 15], [20, 30], [12, 36]] : [[10, 15], [12, 18], [20, 30], [15, 30]];
      const [a, b] = pick(r, pairs), c = a * b / (a + b);
      if (level === "sulit" && Number.isInteger(c)) {
        const x = ri(r, 1, Math.max(1, Math.floor(c) - 1)), rem = 1 - x * (1 / a + 1 / b), t = rem * a;
        if (Number.isInteger(Math.round(t * 100) / 100)) return build(r, `Andi menyelesaikan pekerjaan dalam ${a} hari, Budi dalam ${b} hari. Mereka bekerja bersama selama ${x} hari, lalu Budi berhenti. Berapa hari lagi Andi perlu bekerja sendiri?`, Math.round(t * 100) / 100, [c - x, a - x, Math.round(rem * b * 100) / 100, c, t + 1], `Bersama ${x} hari: ${x} × (1/${a} + 1/${b}) = ${fmtN(x * (1 / a + 1 / b))} bagian. Sisa ${fmtN(rem)} bagian dikerjakan Andi: ${fmtN(rem)} × ${a} = ${fmtN(t)} hari.`, level, "pekerjaan");
      }
      return build(r, `Andi dapat menyelesaikan sebuah pekerjaan dalam ${a} hari, sedangkan Budi dalam ${b} hari. Jika bekerja bersama, pekerjaan selesai dalam ... hari.`, c, [(a + b) / 2, b - a, a, c + 1, (a + b) / 4], `Per hari bersama: 1/${a} + 1/${b} = ${a + b}/${a * b}. Waktu = ${a * b}/${a + b} = ${fmtN(c)} hari. Rumus cepat: (a × b) ÷ (a + b).`, level, "pekerjaan");
    },
    kecepatan(r, level) {
      if (level === "mudah") {
        const v = pick(r, [40, 45, 50, 60, 72, 80]), t = pick(r, [2, 3, 4, 1.5, 2.5]), s = v * t;
        return build(r, `Sebuah mobil melaju ${v} km/jam selama ${String(t).replace(".", ",")} jam. Berapa jarak yang ditempuh?`, s, [s + v, v + t, s - 10, s * 2, s / 2 + 5], `Jarak = kecepatan × waktu = ${v} × ${String(t).replace(".", ",")} = ${fmtN(s)} km.`, level, "kecepatan", v => fmtN(v) + " km");
      }
      if (level === "sedang") {
        const s = pick(r, [120, 150, 180, 240]), v = pick(r, [40, 60, 80]), t = s / v, start = ri(r, 6, 9);
        const endMin = start * 60 + t * 60, show = m => `${String(Math.floor(m / 60)).padStart(2, "0")}.${String(Math.round(m % 60)).padStart(2, "0")}`;
        return build(r, `Rina berangkat pukul ${String(start).padStart(2, "0")}.00 menempuh jarak ${s} km dengan kecepatan rata-rata ${v} km/jam. Pukul berapa Rina tiba?`, endMin, [endMin + 30, endMin - 30, endMin + 60, start * 60 + s], `Waktu = jarak ÷ kecepatan = ${s} ÷ ${v} = ${fmtN(t)} jam (${t * 60} menit). Tiba pukul ${show(endMin)}.`, level, "kecepatan", show);
      }
      const v1 = pick(r, [40, 50, 60]), v2 = pick(r, [45, 55, 65, 70]), t = pick(r, [2, 3, 1.5]), s = (v1 + v2) * t;
      return build(r, `Kota A dan B berjarak ${s} km. Mobil dari A melaju ${v1} km/jam dan mobil dari B melaju ${v2} km/jam, berangkat bersamaan saling mendekat. Setelah berapa jam mereka berpapasan?`, t, [s / v1, s / v2, t + 0.5, t * 2, s / (v2 - v1 || 10)], `Saat berpapasan, kecepatan dijumlahkan: ${v1} + ${v2} = ${v1 + v2} km/jam. Waktu = ${s} ÷ ${v1 + v2} = ${fmtN(t)} jam.`, level, "kecepatan", v => fmtN(Math.round(v * 100) / 100) + " jam");
    },
    untungrugi(r, level) {
      if (level === "mudah") {
        const b = ri(r, 8, 40) * 5000, u = pick(r, [10, 20, 25, 30]), j = b * (100 + u) / 100;
        return build(r, `Pedagang membeli barang seharga ${rp(b)} dan menjualnya dengan untung ${u}%. Berapa harga jualnya?`, j, [b * u / 100, b + u * 1000, j + b * 0.05, j - b * 0.05], `Untung = ${u}% × ${rp(b)} = ${rp(b * u / 100)}. Harga jual = ${rp(b)} + ${rp(b * u / 100)} = ${rp(j)}.`, level, "untungrugi", rp);
      }
      if (level === "sedang") {
        const b = ri(r, 10, 40) * 10000, u = pick(r, [10, 15, 20, 25]), j = b * (100 + u) / 100;
        return build(r, `Sebuah barang dijual ${rp(j)} dengan keuntungan ${u}%. Berapa harga belinya?`, b, [j * (100 - u) / 100, j - u * 1000, b + b * 0.05, b - b * 0.1], `Harga jual = ${100 + u}% × harga beli. Harga beli = ${rp(j)} × 100/${100 + u} = ${rp(b)}. Jangan hitung ${u}% dari harga jual.`, level, "untungrugi", rp);
      }
      const n = pick(r, [20, 25, 40, 50]), hb = pick(r, [6000, 8000, 10000, 12000]), rusak = pick(r, [2, 4, 5]), hj = hb * pick(r, [1.4, 1.5, 1.6]);
      const modal = n * hb, jual = (n - rusak) * hj, pct = Math.round((jual - modal) / modal * 1000) / 10;
      if (pct <= 0) return GEN.untungrugi(r, level);
      return build(r, `Pedagang membeli ${n} buah dengan harga ${rp(hb)} per buah. Sebanyak ${rusak} buah busuk, sisanya dijual ${rp(hj)} per buah. Persentase keuntungannya adalah ...`, pct, [Math.round((hj - hb) / hb * 1000) / 10, pct + 5, pct - 5, Math.round((jual - modal) / jual * 1000) / 10], `Modal = ${n} × ${rp(hb)} = ${rp(modal)}. Penjualan = ${n - rusak} × ${rp(hj)} = ${rp(jual)}. Untung = ${rp(jual - modal)} = ${fmtN(pct)}% dari modal.`, level, "untungrugi", v => fmtN(v) + "%");
    }
    ,
    rataRata(r, level) {
      if (level === "mudah") {
        const base = ri(r, 60, 80), xs = [0, 1, 2, 3, 4].map(() => base + ri(r, -8, 8)), s = xs.reduce((a, b) => a + b, 0);
        const fix = (5 - (s % 5)) % 5; xs[4] += fix; const avg = (s + fix) / 5;
        return build(r, `Rata-rata dari ${xs.join(", ")} adalah ...`, avg, [avg + 1, avg - 1, avg + 2, Math.max(...xs), avg - 2], `Jumlahkan semua: ${xs.join(" + ")} = ${s + fix}. Bagi banyak data: ${s + fix} ÷ 5 = ${avg}.`, level, "rataRata");
      }
      if (level === "sedang") {
        const n = pick(r, [4, 5, 6, 8]), a = ri(r, 65, 75), b = a + pick(r, [1, 2, 3]), x = b * (n + 1) - a * n;
        return build(r, `Rata-rata nilai ${n} peserta adalah ${a}. Setelah satu peserta baru masuk, rata-ratanya menjadi ${b}. Berapa nilai peserta baru?`, x, [b, a + b - 60, x - (b - a), x + n, b + n], `Jumlah awal = ${n} × ${a} = ${n * a}. Jumlah baru = ${n + 1} × ${b} = ${(n + 1) * b}. Nilai peserta baru = ${(n + 1) * b} − ${n * a} = ${x}.`, level, "rataRata");
      }
      const n = pick(r, [8, 10, 12]), a = ri(r, 14, 25), b = a - pick(r, [1, 2]), x = a * n - b * (n - 1);
      return build(r, `Rata-rata ${n} bilangan adalah ${a}. Jika satu bilangan dikeluarkan, rata-ratanya menjadi ${b}. Bilangan yang dikeluarkan adalah ...`, x, [a + b, x - (a - b), a, x + n, b * 2], `Jumlah awal = ${n} × ${a} = ${a * n}. Jumlah sisa = ${n - 1} × ${b} = ${b * (n - 1)}. Bilangan yang dikeluarkan = ${a * n} − ${b * (n - 1)} = ${x}.`, level, "rataRata");
    },
    umur(r, level) {
      if (level === "mudah") {
        const k = pick(r, [3, 4, 5]), c = ri(r, 6, 14), tot = c * (k + 1);
        return build(r, `Umur ayah ${k} kali umur anaknya. Jumlah umur mereka ${tot} tahun. Berapa umur anak?`, c, [c * k, tot / 2, c + k, c - 2, tot / k], `Misal umur anak = x, ayah = ${k}x. x + ${k}x = ${tot}, jadi ${k + 1}x = ${tot} dan x = ${c} tahun.`, level, "umur", v => v + " tahun");
      }
      if (level === "sedang") {
        const k = pick(r, [2, 3]), y = pick(r, [3, 4, 5, 6]), b = ri(r, y + 4, y + 14), a = k * (b - y) + y;
        return build(r, `${y} tahun lalu, umur Rani ${k} kali umur Sinta. Sekarang jumlah umur mereka ${a + b} tahun. Berapa umur Rani sekarang?`, a, [b, a - y, a + y, k * b, a + b - y], `Misal umur Sinta sekarang = s, Rani = r. r − ${y} = ${k}(s − ${y}) dan r + s = ${a + b}. Substitusi r = ${a + b} − s: ${a + b} − s − ${y} = ${k}s − ${k * y}, jadi ${k + 1}s = ${a + b - y + k * y}, s = ${b}, r = ${a} tahun.`, level, "umur", v => v + " tahun");
      }
      const x = pick(r, [3, 4, 5, 6]), t = 2 * x;
      return build(r, `Perbandingan umur Kakak dan Adik sekarang 5 : 3. ${t} tahun lagi perbandingannya menjadi 7 : 5. Berapa umur Kakak sekarang?`, 5 * x, [3 * x, 5 * x + t, 7 * x, 5 * x - 2, 4 * x], `Misal Kakak = 5x, Adik = 3x. (5x + ${t}) : (3x + ${t}) = 7 : 5 → 5(5x + ${t}) = 7(3x + ${t}) → 25x + ${5 * t} = 21x + ${7 * t} → 4x = ${2 * t}, x = ${x}. Kakak = 5 × ${x} = ${5 * x} tahun.`, level, "umur", v => v + " tahun");
    },
    bunga(r, level) {
      if (level === "mudah") {
        const m = ri(r, 2, 20) * 1000000, p = pick(r, [5, 6, 8, 10, 12]), t = pick(r, [1, 2, 3]), b = m * p * t / 100;
        return build(r, `Modal ${rp(m)} disimpan dengan bunga tunggal ${p}% per tahun. Berapa total bunga setelah ${t} tahun?`, b, [m * p / 100, b + m * 0.01, m + b, b / 2, b * 2], `Bunga = modal × persen × waktu = ${rp(m)} × ${p}% × ${t} = ${rp(b)}.`, level, "bunga", rp);
      }
      if (level === "sedang") {
        const m = ri(r, 2, 12) * 1200000, p = pick(r, [6, 9, 12]), n = pick(r, [4, 6, 8, 9]), b = m * p / 100 * n / 12, tot = m + b;
        return build(r, `Rina menabung ${rp(m)} di bank dengan bunga tunggal ${p}% per tahun. Berapa jumlah tabungannya setelah ${n} bulan?`, tot, [m + m * p / 100, m + b / 2, m + m * p / 100 * n / 10, b, tot + m * 0.02], `Bunga ${n} bulan = ${rp(m)} × ${p}% × ${n}/12 = ${rp(b)}. Tabungan = ${rp(m)} + ${rp(b)} = ${rp(tot)}.`, level, "bunga", rp);
      }
      const m = ri(r, 2, 10) * 1200000, p = pick(r, [6, 9, 12]), n = pick(r, [5, 8, 10, 15, 18]), tot = m + m * p / 100 * n / 12;
      return build(r, `Tabungan awal ${rp(m)} dengan bunga tunggal ${p}% per tahun menjadi ${rp(tot)}. Berapa lama uang itu ditabung?`, n, [n + 2, n - 2, n * 2, Math.round(n / 2), n + 6], `Bunga = ${rp(tot)} − ${rp(m)} = ${rp(tot - m)}. Bunga per bulan = ${rp(m)} × ${p}% ÷ 12 = ${rp(m * p / 1200)}. Lama = ${rp(tot - m)} ÷ ${rp(m * p / 1200)} = ${n} bulan.`, level, "bunga", v => v + " bulan");
    }
  };

  /* ---------- Bank soal tetap ----------
     Penulisan: jawaban benar selalu ditulis sebagai pilihan PERTAMA, lalu diacak saat ditampilkan. */
  const K = (topic, level, q, options, exp) => ({ topic, level, q, options, answer: 0, exp });
  const BANK = [
    /* ===== TWK · Pancasila ===== */
    K("pancasila", "mudah", "Lambang sila ketiga Pancasila adalah ...", ["Pohon beringin", "Bintang", "Rantai", "Kepala banteng", "Padi dan kapas"], "Sila ketiga (Persatuan Indonesia) dilambangkan pohon beringin."),
    K("pancasila", "mudah", "Lambang sila pertama Pancasila adalah ...", ["Bintang", "Rantai", "Pohon beringin", "Kepala banteng", "Padi dan kapas"], "Sila pertama (Ketuhanan Yang Maha Esa) dilambangkan bintang."),
    K("pancasila", "mudah", "Lambang sila kelima Pancasila adalah ...", ["Padi dan kapas", "Kepala banteng", "Rantai", "Bintang", "Pohon beringin"], "Sila kelima (Keadilan sosial) dilambangkan padi dan kapas."),
    K("pancasila", "mudah", "Rantai pada perisai Garuda Pancasila melambangkan sila ...", ["Kedua", "Pertama", "Ketiga", "Keempat", "Kelima"], "Rantai melambangkan sila kedua, Kemanusiaan yang adil dan beradab."),
    K("pancasila", "mudah", "Pancasila sebagai dasar negara tercantum dalam ...", ["Pembukaan UUD 1945 alinea keempat", "Batang Tubuh UUD 1945 Pasal 1", "Pembukaan UUD 1945 alinea pertama", "Ketetapan MPR", "Piagam Jakarta"], "Rumusan Pancasila yang sah tercantum dalam Pembukaan UUD 1945 alinea keempat."),
    K("pancasila", "sedang", "Hari Lahir Pancasila diperingati setiap tanggal ...", ["1 Juni", "1 Oktober", "18 Agustus", "22 Juni", "17 Agustus"], "1 Juni, merujuk pidato Soekarno di sidang BPUPKI 1 Juni 1945. 1 Oktober adalah Hari Kesaktian Pancasila."),
    K("pancasila", "sedang", "Hari Kesaktian Pancasila diperingati setiap tanggal ...", ["1 Oktober", "1 Juni", "30 September", "18 Agustus", "28 Oktober"], "1 Oktober, sehari setelah peristiwa G30S 1965."),
    K("pancasila", "sedang", "Rumusan Pancasila yang sah ditetapkan oleh PPKI pada tanggal ...", ["18 Agustus 1945", "17 Agustus 1945", "1 Juni 1945", "22 Juni 1945", "29 Mei 1945"], "PPKI mengesahkan UUD 1945 beserta Pembukaannya (memuat Pancasila) pada 18 Agustus 1945."),
    K("pancasila", "sedang", "Panitia Sembilan yang merumuskan Piagam Jakarta diketuai oleh ...", ["Soekarno", "Mohammad Hatta", "Mohammad Yamin", "Radjiman Wedyodiningrat", "Soepomo"], "Panitia Sembilan diketuai Soekarno dan menghasilkan Piagam Jakarta pada 22 Juni 1945."),
    K("pancasila", "sedang", "Tokoh yang menyampaikan gagasan dasar negara pada sidang BPUPKI tanggal 29 Mei 1945 adalah ...", ["Mohammad Yamin", "Soekarno", "Soepomo", "Mohammad Hatta", "Ki Hajar Dewantara"], "Urutannya: Mohammad Yamin (29 Mei), Soepomo (31 Mei), Soekarno (1 Juni 1945)."),
    K("pancasila", "sedang", "Soepomo menyampaikan gagasan dasar negara dalam sidang BPUPKI pada tanggal ...", ["31 Mei 1945", "29 Mei 1945", "1 Juni 1945", "22 Juni 1945", "18 Agustus 1945"], "Soepomo berpidato pada 31 Mei 1945."),
    K("pancasila", "sulit", "Perubahan sila pertama Piagam Jakarta menjadi \"Ketuhanan Yang Maha Esa\" dilakukan demi ...", ["Menjaga persatuan bangsa yang majemuk", "Menyesuaikan dengan konstitusi negara lain", "Memenuhi permintaan pemerintah Jepang", "Mempercepat proklamasi", "Menghapus peran agama dalam negara"], "Perubahan disampaikan melalui Mohammad Hatta setelah ada keberatan dari wakil Indonesia timur, demi persatuan seluruh bangsa."),
    K("pancasila", "sulit", "Sikap yang paling mencerminkan sila kedua Pancasila adalah ...", ["Mengakui persamaan derajat, hak, dan kewajiban setiap manusia", "Mengutamakan musyawarah dalam rapat", "Bangga menggunakan produk dalam negeri", "Bekerja keras untuk kemajuan bersama", "Menjalankan ibadah sesuai agamanya"], "Musyawarah = sila 4, cinta produk dalam negeri = sila 3, kemajuan bersama = sila 5, ibadah = sila 1."),
    K("pancasila", "sulit", "Sikap yang paling mencerminkan sila keempat Pancasila adalah ...", ["Tidak memaksakan kehendak kepada orang lain dalam musyawarah", "Menghormati hak milik orang lain", "Membina kerukunan antarumat beragama", "Rela berkorban demi bangsa", "Gemar menolong sesama"], "Sila keempat: kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan."),
    K("pancasila", "sulit", "Sikap yang paling mencerminkan sila kelima Pancasila adalah ...", ["Menghormati hak orang lain dan tidak bergaya hidup mewah", "Mengakui persamaan derajat setiap manusia", "Mengutamakan musyawarah untuk mufakat", "Membina kerukunan antarumat beragama", "Cinta tanah air dan bangsa"], "Butir sila kelima antara lain menghormati hak orang lain dan tidak bergaya hidup mewah."),
    K("pancasila", "sulit", "Pancasila sebagai sumber segala sumber hukum negara ditegaskan dalam ...", ["UU Nomor 12 Tahun 2011", "UU Nomor 39 Tahun 1999", "UU Nomor 24 Tahun 2009", "UU Nomor 5 Tahun 2014", "UU Nomor 23 Tahun 2014"], "Pasal 2 UU 12/2011 tentang Pembentukan Peraturan Perundang-undangan."),

    /* ===== TWK · UUD 1945 ===== */
    K("uud", "mudah", "\"Negara Indonesia adalah negara hukum\" tercantum dalam UUD 1945 pasal ...", ["Pasal 1 ayat (3)", "Pasal 1 ayat (1)", "Pasal 1 ayat (2)", "Pasal 27 ayat (1)", "Pasal 28D ayat (1)"], "Pasal 1 ayat (3). Ayat (1): negara kesatuan berbentuk republik; ayat (2): kedaulatan di tangan rakyat."),
    K("uud", "mudah", "Hak setiap warga negara untuk mendapat pendidikan diatur dalam UUD 1945 pasal ...", ["Pasal 31 ayat (1)", "Pasal 29 ayat (2)", "Pasal 33 ayat (3)", "Pasal 30 ayat (1)", "Pasal 27 ayat (2)"], "Pasal 31 ayat (1): setiap warga negara berhak mendapat pendidikan."),
    K("uud", "mudah", "Ketentuan bahwa Bendera Negara Indonesia ialah Sang Merah Putih terdapat dalam pasal ...", ["Pasal 35", "Pasal 36", "Pasal 36A", "Pasal 36B", "Pasal 37"], "Pasal 35. Pasal 36 bahasa negara, 36A lambang negara, 36B lagu kebangsaan."),
    K("uud", "mudah", "Ketentuan bahwa Bahasa Negara ialah Bahasa Indonesia terdapat dalam pasal ...", ["Pasal 36", "Pasal 35", "Pasal 36A", "Pasal 36B", "Pasal 32"], "Pasal 36 UUD 1945."),
    K("uud", "sedang", "Lagu kebangsaan Indonesia Raya diatur dalam UUD 1945 pasal ...", ["Pasal 36B", "Pasal 36A", "Pasal 36", "Pasal 35", "Pasal 36C"], "Pasal 36B: Lagu Kebangsaan ialah Indonesia Raya."),
    K("uud", "sedang", "Lambang Negara Garuda Pancasila dengan semboyan Bhinneka Tunggal Ika diatur dalam pasal ...", ["Pasal 36A", "Pasal 36B", "Pasal 35", "Pasal 36", "Pasal 37"], "Pasal 36A UUD 1945."),
    K("uud", "sedang", "\"Presiden Republik Indonesia memegang kekuasaan pemerintahan menurut Undang-Undang Dasar\" adalah bunyi ...", ["Pasal 4 ayat (1)", "Pasal 5 ayat (1)", "Pasal 6 ayat (1)", "Pasal 7", "Pasal 10"], "Pasal 4 ayat (1) UUD 1945."),
    K("uud", "sedang", "\"Bumi dan air dan kekayaan alam yang terkandung di dalamnya dikuasai oleh negara\" adalah bunyi pasal ...", ["Pasal 33 ayat (3)", "Pasal 33 ayat (1)", "Pasal 34 ayat (1)", "Pasal 23 ayat (1)", "Pasal 28H ayat (1)"], "Pasal 33 ayat (3) UUD 1945."),
    K("uud", "sedang", "Menurut Pasal 7 UUD 1945, presiden dan wakil presiden memegang jabatan selama ...", ["5 tahun dan dapat dipilih kembali dalam jabatan yang sama hanya untuk satu kali masa jabatan", "5 tahun dan dapat dipilih kembali tanpa batas", "4 tahun dan dapat dipilih kembali dua kali", "7 tahun tanpa dapat dipilih kembali", "5 tahun dan dapat dipilih kembali dua kali"], "Pasal 7 hasil amandemen pertama membatasi presiden maksimal dua periode."),
    K("uud", "sedang", "\"Fakir miskin dan anak-anak yang terlantar dipelihara oleh negara\" tercantum dalam ...", ["Pasal 34 ayat (1)", "Pasal 33 ayat (1)", "Pasal 28H ayat (1)", "Pasal 31 ayat (2)", "Pasal 27 ayat (2)"], "Pasal 34 ayat (1) UUD 1945."),
    K("uud", "sedang", "Kemerdekaan berserikat, berkumpul, dan mengeluarkan pendapat dijamin secara khusus dalam ...", ["Pasal 28E ayat (3)", "Pasal 28A", "Pasal 28B ayat (1)", "Pasal 29 ayat (2)", "Pasal 31 ayat (1)"], "Pasal 28E ayat (3): setiap orang berhak atas kebebasan berserikat, berkumpul, dan mengeluarkan pendapat."),
    K("uud", "sulit", "Negara memprioritaskan anggaran pendidikan sekurang-kurangnya ...", ["20% dari APBN dan APBD", "10% dari APBN", "15% dari APBN dan APBD", "25% dari APBN", "20% dari APBN saja"], "Pasal 31 ayat (4) UUD 1945."),
    K("uud", "sulit", "Ketentuan UUD 1945 yang menyatakan khusus tentang bentuk NKRI tidak dapat dilakukan perubahan terdapat pada ...", ["Pasal 37 ayat (5)", "Pasal 1 ayat (1)", "Pasal 18 ayat (1)", "Pasal 25A", "Pasal 36A"], "Pasal 37 ayat (5)."),
    K("uud", "sulit", "\"Tiap-tiap warga negara berhak dan wajib ikut serta dalam usaha pertahanan dan keamanan negara\" diatur dalam ...", ["Pasal 30 ayat (1)", "Pasal 27 ayat (3)", "Pasal 30 ayat (2)", "Pasal 28J ayat (1)", "Pasal 27 ayat (1)"], "Pasal 30 ayat (1). Pasal 27 ayat (3) bunyinya tentang upaya pembelaan negara."),
    K("uud", "sulit", "Pembatasan hak asasi manusia yang ditetapkan dengan undang-undang diatur dalam ...", ["Pasal 28J ayat (2)", "Pasal 28I ayat (1)", "Pasal 28A", "Pasal 28D ayat (1)", "Pasal 28H ayat (4)"], "Pasal 28J ayat (2): dalam menjalankan hak dan kebebasannya, setiap orang wajib tunduk pada pembatasan yang ditetapkan dengan undang-undang."),
    K("uud", "sulit", "Hak untuk hidup dan hak untuk tidak disiksa sebagai hak yang tidak dapat dikurangi dalam keadaan apa pun diatur dalam ...", ["Pasal 28I ayat (1)", "Pasal 28J ayat (2)", "Pasal 28A", "Pasal 28G ayat (1)", "Pasal 27 ayat (1)"], "Pasal 28I ayat (1) UUD 1945."),
    K("uud", "sulit", "Pembagian wilayah NKRI atas daerah provinsi, kabupaten, dan kota diatur dalam ...", ["Pasal 18 ayat (1)", "Pasal 25A", "Pasal 18B ayat (1)", "Pasal 1 ayat (1)", "Pasal 22D"], "Pasal 18 ayat (1) UUD 1945."),

    /* ===== TWK · Amandemen & lembaga negara ===== */
    K("amandemen", "mudah", "UUD 1945 diamandemen sebanyak ...", ["4 kali", "2 kali", "3 kali", "5 kali", "6 kali"], "Empat kali: 1999, 2000, 2001, 2002."),
    K("amandemen", "mudah", "Amandemen pertama UUD 1945 dilakukan pada tahun ...", ["1999", "1998", "2000", "2001", "2002"], "Amandemen pertama 1999, kedua 2000, ketiga 2001, keempat 2002."),
    K("amandemen", "mudah", "Lembaga yang berwenang mengubah dan menetapkan UUD adalah ...", ["MPR", "DPR", "Presiden", "Mahkamah Konstitusi", "DPD"], "Pasal 3 ayat (1)."),
    K("amandemen", "mudah", "Lembaga yang memiliki fungsi legislasi, anggaran, dan pengawasan adalah ...", ["DPR", "MPR", "BPK", "Mahkamah Agung", "Presiden"], "Pasal 20A ayat (1): DPR memiliki fungsi legislasi, anggaran, dan pengawasan."),
    K("amandemen", "sedang", "Lembaga negara yang dihapus melalui amandemen UUD 1945 adalah ...", ["Dewan Pertimbangan Agung", "Badan Pemeriksa Keuangan", "Komisi Yudisial", "Mahkamah Agung", "Dewan Perwakilan Daerah"], "DPA dihapus pada amandemen keempat. KY, DPD, dan MK justru lahir lewat amandemen."),
    K("amandemen", "sedang", "Kewenangan menguji undang-undang terhadap UUD dimiliki oleh ...", ["Mahkamah Konstitusi", "Mahkamah Agung", "Komisi Yudisial", "DPR", "MPR"], "MK menguji UU terhadap UUD. MA menguji peraturan di bawah UU terhadap UU."),
    K("amandemen", "sedang", "Lembaga negara yang berwenang memutus pembubaran partai politik adalah ...", ["Mahkamah Konstitusi", "Mahkamah Agung", "Komisi Pemilihan Umum", "DPR", "Presiden"], "Pasal 24C ayat (1)."),
    K("amandemen", "sedang", "Lembaga yang bertugas memeriksa pengelolaan dan tanggung jawab tentang keuangan negara adalah ...", ["Badan Pemeriksa Keuangan", "Bank Indonesia", "Kementerian Keuangan", "BPKP", "Komisi Yudisial"], "Pasal 23E ayat (1)."),
    K("amandemen", "sedang", "Kekuasaan kehakiman menurut UUD 1945 dilakukan oleh ...", ["Mahkamah Agung dan Mahkamah Konstitusi", "Mahkamah Agung dan Komisi Yudisial", "Mahkamah Konstitusi dan Kejaksaan", "Mahkamah Agung saja", "Komisi Yudisial dan Kejaksaan"], "Pasal 24 ayat (2). Komisi Yudisial bukan pelaku kekuasaan kehakiman."),
    K("amandemen", "sulit", "Lembaga yang berwenang mengusulkan pengangkatan hakim agung adalah ...", ["Komisi Yudisial", "Mahkamah Konstitusi", "DPR", "Presiden", "Mahkamah Agung"], "Pasal 24B ayat (1)."),
    K("amandemen", "sulit", "Pemilihan presiden dan wakil presiden secara langsung oleh rakyat diatur dalam pasal ...", ["Pasal 6A", "Pasal 6", "Pasal 7", "Pasal 7A", "Pasal 8"], "Pasal 6A ayat (1), hasil amandemen ketiga (2001)."),
    K("amandemen", "sulit", "Sebelum MPR memberhentikan presiden atas usul DPR, lembaga yang harus memeriksa dan memutus pendapat DPR adalah ...", ["Mahkamah Konstitusi", "Mahkamah Agung", "Komisi Yudisial", "DPD", "BPK"], "Pasal 7B UUD 1945."),
    K("amandemen", "sulit", "Ketentuan bahwa negara memiliki suatu bank sentral terdapat dalam ...", ["Pasal 23D", "Pasal 23E", "Pasal 33 ayat (4)", "Pasal 23C", "Pasal 34 ayat (3)"], "Pasal 23D, hasil amandemen keempat."),

    /* ===== TWK · Sejarah & NKRI ===== */
    K("sejarah", "mudah", "Sumpah Pemuda diikrarkan pada tanggal ...", ["28 Oktober 1928", "20 Mei 1908", "17 Agustus 1945", "1 Juni 1945", "10 November 1945"], "28 Oktober 1928 pada Kongres Pemuda II."),
    K("sejarah", "mudah", "Berdirinya Budi Utomo diperingati sebagai ...", ["Hari Kebangkitan Nasional", "Hari Sumpah Pemuda", "Hari Pahlawan", "Hari Pendidikan Nasional", "Hari Kesaktian Pancasila"], "Budi Utomo berdiri 20 Mei 1908."),
    K("sejarah", "mudah", "Teks proklamasi dibacakan di ...", ["Jalan Pegangsaan Timur 56, Jakarta", "Lapangan Ikada", "Rengasdengklok", "Rumah Laksamana Maeda", "Gedung Proklamasi Bandung"], "Proklamasi dibacakan di kediaman Soekarno, Jalan Pegangsaan Timur 56."),
    K("sejarah", "mudah", "Peristiwa Rengasdengklok terjadi pada tanggal ...", ["16 Agustus 1945", "17 Agustus 1945", "15 Agustus 1945", "18 Agustus 1945", "14 Agustus 1945"], "Golongan muda membawa Soekarno-Hatta ke Rengasdengklok pada 16 Agustus 1945."),
    K("sejarah", "sedang", "Ketua BPUPKI adalah ...", ["Dr. K.R.T. Radjiman Wedyodiningrat", "Ir. Soekarno", "Drs. Mohammad Hatta", "Mr. Soepomo", "Mr. Mohammad Yamin"], "Ketua BPUPKI: Radjiman Wedyodiningrat. Ketua PPKI: Soekarno."),
    K("sejarah", "sedang", "Wakil ketua PPKI adalah ...", ["Mohammad Hatta", "Soekarno", "Radjiman Wedyodiningrat", "Achmad Soebardjo", "Soepomo"], "PPKI diketuai Soekarno dengan wakil Mohammad Hatta."),
    K("sejarah", "sedang", "Naskah proklamasi diketik oleh ...", ["Sayuti Melik", "Mohammad Hatta", "Achmad Soebardjo", "Sukarni", "Fatmawati"], "Sayuti Melik mengetik naskah dari tulisan tangan Soekarno."),
    K("sejarah", "sedang", "Hari Pahlawan 10 November memperingati ...", ["Pertempuran Surabaya tahun 1945", "Pertempuran Ambarawa", "Bandung Lautan Api", "Serangan Umum 1 Maret", "Pertempuran Medan Area"], "Pertempuran besar di Surabaya pada 10 November 1945."),
    K("sejarah", "sedang", "Konferensi Asia Afrika tahun 1955 diselenggarakan di kota ...", ["Bandung", "Jakarta", "Bogor", "Yogyakarta", "Denpasar"], "KAA 1955 berlangsung di Gedung Merdeka, Bandung."),
    K("sejarah", "sedang", "Hasil penting Konferensi Meja Bundar tahun 1949 adalah ...", ["Pengakuan kedaulatan Indonesia oleh Belanda", "Lahirnya Pancasila", "Pembentukan ASEAN", "Kembalinya UUD 1945", "Pembebasan Irian Barat"], "KMB menghasilkan pengakuan kedaulatan kepada Republik Indonesia Serikat."),
    K("sejarah", "sulit", "Dekrit Presiden 5 Juli 1959 berisi, antara lain ...", ["Berlakunya kembali UUD 1945 dan tidak berlakunya UUDS 1950", "Pembentukan negara RIS", "Penetapan Pancasila sebagai asas tunggal", "Pengesahan Konstitusi RIS", "Pemilihan presiden secara langsung"], "Dekrit memberlakukan kembali UUD 1945, mencabut UUDS 1950, dan membubarkan Konstituante."),
    K("sejarah", "sulit", "Deklarasi Djuanda 1957 berkaitan dengan ...", ["Wilayah perairan Indonesia sebagai satu kesatuan", "Pembentukan ASEAN", "Pembebasan Irian Barat", "Konferensi Asia Afrika", "Penyerahan kedaulatan dari Belanda"], "Laut di antara pulau-pulau Indonesia dinyatakan sebagai bagian wilayah NKRI."),
    K("sejarah", "sulit", "Konstitusi yang berlaku di Indonesia pada periode 1950–1959 adalah ...", ["UUDS 1950", "UUD 1945", "Konstitusi RIS", "Piagam Jakarta", "UUD 1945 hasil amandemen"], "UUDS 1950 berlaku sampai Dekrit 5 Juli 1959. Konstitusi RIS berlaku 1949–1950."),
    K("sejarah", "sulit", "Lagu Indonesia Raya pertama kali diperdengarkan pada Kongres Pemuda II oleh ...", ["W.R. Supratman", "Ismail Marzuki", "C. Simanjuntak", "Kusbini", "H. Mutahar"], "Wage Rudolf Supratman memainkannya dengan biola pada 28 Oktober 1928."),
    K("sejarah", "sulit", "Istilah Trisila dan Ekasila sebagai \"perasan\" Pancasila dikemukakan oleh ...", ["Soekarno", "Mohammad Yamin", "Soepomo", "Mohammad Hatta", "Ki Bagus Hadikusumo"], "Soekarno dalam pidato 1 Juni 1945: Pancasila dapat diperas menjadi Trisila, lalu Ekasila (gotong royong)."),

    /* ===== TWK · Bhinneka, bela negara, nasionalisme ===== */
    K("bhinneka", "mudah", "Semboyan Bhinneka Tunggal Ika berasal dari kitab ...", ["Sutasoma", "Negarakertagama", "Pararaton", "Arjunawiwaha", "Bharatayudha"], "Kitab Sutasoma karya Mpu Tantular."),
    K("bhinneka", "mudah", "Arti semboyan Bhinneka Tunggal Ika adalah ...", ["Berbeda-beda tetapi tetap satu", "Bersatu kita teguh", "Satu nusa satu bangsa", "Gotong royong", "Persatuan Indonesia"], "Bhinneka = beragam, tunggal = satu, ika = itu."),
    K("bhinneka", "mudah", "Empat pilar kebangsaan yang disosialisasikan MPR adalah Pancasila, UUD 1945, NKRI, dan ...", ["Bhinneka Tunggal Ika", "Sumpah Pemuda", "Wawasan Nusantara", "Ketahanan Nasional", "Proklamasi"], "Empat pilar: Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika."),
    K("bhinneka", "mudah", "Hak dan kewajiban ikut serta dalam upaya pembelaan negara diatur dalam ...", ["Pasal 27 ayat (3)", "Pasal 30 ayat (2)", "Pasal 28 ayat (1)", "Pasal 31 ayat (1)", "Pasal 33 ayat (3)"], "Pasal 27 ayat (3) UUD 1945."),
    K("bhinneka", "sedang", "Huruf \"H\" dalam nilai dasar ASN BerAKHLAK adalah ...", ["Harmonis", "Hormat", "Hemat", "Handal", "Humanis"], "BerAKHLAK: Berorientasi pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif."),
    K("bhinneka", "sedang", "Nilai BerAKHLAK yang berarti bertanggung jawab atas kepercayaan yang diberikan adalah ...", ["Akuntabel", "Kompeten", "Loyal", "Adaptif", "Kolaboratif"], "Akuntabel: bertanggung jawab atas kepercayaan yang diberikan."),
    K("bhinneka", "sedang", "Contoh bela negara non-fisik bagi pegawai negeri adalah ...", ["Bekerja jujur dan menolak korupsi", "Mengikuti wajib militer", "Menjaga perbatasan", "Mengikuti latihan perang", "Membeli senjata"], "Bela negara non-fisik dilakukan lewat profesi: jujur, disiplin, menolak korupsi."),
    K("bhinneka", "sedang", "Berikut yang termasuk ancaman nonmiliter adalah ...", ["Peredaran narkoba dan penyebaran hoaks", "Agresi militer negara lain", "Pemberontakan bersenjata", "Blokade laut oleh armada asing", "Pelanggaran wilayah udara oleh pesawat tempur asing"], "Ancaman nonmiliter tidak memakai kekuatan bersenjata, misalnya narkoba, hoaks, dan ancaman ideologi."),
    K("bhinneka", "sedang", "Nasionalisme dapat diartikan sebagai ...", ["Paham yang menempatkan kesetiaan tertinggi individu kepada bangsa dan negara", "Paham yang mengutamakan kepentingan pribadi", "Sikap mengagungkan bangsa sendiri dan merendahkan bangsa lain", "Paham yang menolak kerja sama internasional", "Paham kesukuan"], "Mengagungkan bangsa sendiri sambil merendahkan bangsa lain adalah chauvinisme, bukan nasionalisme yang sehat."),
    K("bhinneka", "sulit", "Seorang rekanan memberi Anda bingkisan berisi uang setelah proyeknya Anda proses. Sikap yang paling tepat adalah ...", ["Menolak dengan sopan dan melaporkannya sesuai ketentuan gratifikasi", "Menerima karena proyek sudah selesai", "Menerima lalu membagi ke rekan satu tim", "Menerima tapi tidak memakainya", "Mengembalikan setengahnya"], "Pemberian terkait jabatan termasuk gratifikasi. Tolak, dan bila terlanjur diterima, laporkan sesuai ketentuan."),
    K("bhinneka", "sulit", "Wawasan nusantara adalah ...", ["Cara pandang bangsa Indonesia tentang diri dan lingkungannya dengan mengutamakan persatuan", "Konsep pertahanan wilayah laut", "Kebijakan luar negeri bebas aktif", "Konsep pembagian wilayah otonomi daerah", "Doktrin pertahanan rakyat semesta"], "Wawasan nusantara mengutamakan persatuan dan kesatuan wilayah."),
    K("bhinneka", "sulit", "Sistem pertahanan negara Indonesia bersifat ...", ["Semesta, melibatkan seluruh warga negara, wilayah, dan sumber daya", "Hanya dilakukan oleh TNI", "Defensif tanpa melibatkan rakyat", "Bergantung pada aliansi militer", "Hanya berlaku saat perang"], "UU Nomor 3 Tahun 2002 tentang Pertahanan Negara: sistem pertahanan bersifat semesta."),
    K("bhinneka", "sulit", "Tujuan negara Indonesia, seperti melindungi segenap bangsa dan mencerdaskan kehidupan bangsa, tercantum dalam ...", ["Pembukaan UUD 1945 alinea keempat", "Pembukaan UUD 1945 alinea pertama", "Pasal 1 UUD 1945", "Pembukaan UUD 1945 alinea ketiga", "Pasal 31 UUD 1945"], "Alinea keempat memuat tujuan negara dan dasar negara."),
    K("bhinneka", "sulit", "Kewajiban penggunaan Bahasa Indonesia dalam dokumen resmi negara diatur dalam ...", ["UU Nomor 24 Tahun 2009", "UU Nomor 12 Tahun 2011", "UU Nomor 5 Tahun 2014", "UU Nomor 20 Tahun 2003", "UU Nomor 40 Tahun 2008"], "UU 24/2009 tentang Bendera, Bahasa, dan Lambang Negara, serta Lagu Kebangsaan."),

    /* ===== TWK · Studi kasus (format SKD terbaru) ===== */
    K("kasus", "sedang", "Sekelompok warga menolak pembangunan rumah ibadah agama lain, padahal izinnya sudah lengkap sesuai aturan. Sikap yang sesuai nilai Pancasila adalah ...", ["Menghormati keputusan yang sah dan menjaga toleransi, sambil menyampaikan keberatan lewat dialog bila ada", "Ikut menolak karena mayoritas warga menolak", "Menghalangi pembangunan secara fisik", "Membiarkan saja karena bukan urusan pribadi", "Meminta pembangunan dipindah ke daerah lain"], "Sila pertama dan ketiga: kebebasan beragama dijamin, dan perbedaan diselesaikan lewat dialog serta jalur hukum."),
    K("kasus", "mudah", "Rekan kerja Anda membagikan berita tentang pemerintah yang belum jelas kebenarannya di grup kantor. Sikap Anda ...", ["Mengingatkannya untuk mengecek kebenaran berita dan tidak ikut menyebarkannya", "Ikut membagikan agar semua tahu", "Membalas dengan berita tandingan", "Mengabaikannya", "Keluar dari grup"], "Menangkal hoaks adalah bagian dari bela negara non-fisik."),
    K("kasus", "mudah", "Menjelang pemilu, seseorang menawarkan uang agar Anda memilih calon tertentu. Sikap yang tepat adalah ...", ["Menolak dan melaporkannya ke Bawaslu", "Menerima uangnya tapi memilih sesuai hati nurani", "Menerima karena semua orang juga menerima", "Menolak tanpa melapor", "Menawar jumlah yang lebih besar"], "Politik uang merusak demokrasi. Bawaslu adalah lembaga yang menangani pelanggaran pemilu."),
    K("kasus", "sedang", "Sebagai panitia pengadaan, Anda menemukan produk dalam negeri dengan kualitas setara produk impor. Sikap yang mencerminkan nasionalisme adalah ...", ["Mengutamakan produk dalam negeri sesuai ketentuan pengadaan", "Memilih produk impor karena lebih bergengsi", "Memilih yang kemasannya lebih menarik", "Menyerahkan pilihan sepenuhnya ke vendor", "Membeli keduanya agar adil"], "Pemerintah mewajibkan penggunaan produk dalam negeri dalam pengadaan bila tersedia dan memenuhi syarat."),
    K("kasus", "sedang", "Sebuah tarian daerah Indonesia diklaim oleh negara lain. Sikap yang paling tepat sebagai warga negara adalah ...", ["Ikut melestarikan dan mempromosikannya, serta mendukung pemerintah menempuh jalur diplomasi", "Melakukan aksi provokatif di media sosial", "Memboikot semua produk negara itu", "Tidak peduli", "Meminta pemutusan hubungan diplomatik"], "Pelestarian budaya dan diplomasi lebih efektif dan sesuai nilai Pancasila daripada provokasi."),
    K("kasus", "mudah", "Di kampus, mahasiswa dari daerah yang sama cenderung hanya bergaul dengan kelompoknya. Sikap yang mencerminkan persatuan adalah ...", ["Membaur dan aktif dalam kegiatan bersama mahasiswa dari berbagai daerah", "Tetap bergaul dengan teman sedaerah saja", "Membuat organisasi khusus daerah sendiri", "Menghindari mahasiswa daerah lain", "Menunggu diajak lebih dulu"], "Sila ketiga: mengembangkan persatuan Indonesia atas dasar Bhinneka Tunggal Ika."),
    K("kasus", "sedang", "Terjadi ketegangan antarwarga setelah hasil pemilihan kepala desa diumumkan. Langkah yang paling tepat adalah ...", ["Menyelesaikan lewat musyawarah dan menempuh jalur hukum bila ada keberatan", "Mendukung kelompok yang menang", "Menyegel kantor desa", "Meminta pemilihan diulang tanpa dasar", "Membiarkan sampai reda sendiri"], "Sila keempat dan prinsip negara hukum."),
    K("kasus", "mudah", "Teman mengajak Anda bergabung dengan organisasi yang bertujuan mengganti Pancasila sebagai dasar negara. Sikap Anda ...", ["Menolak tegas dan melaporkannya kepada pihak berwenang", "Ikut agar tahu isinya", "Menolak tapi merahasiakannya", "Ikut sebentar lalu keluar", "Menyerahkan keputusan pada teman lain"], "Pancasila adalah dasar negara yang final. Upaya menggantinya mengancam keutuhan NKRI."),
    K("kasus", "sedang", "Rekan kerja Anda yang berbeda agama sedang merayakan hari besar keagamaannya. Sikap Anda ...", ["Menghormati dan membantu menggantikan tugasnya agar ia dapat merayakannya", "Tidak peduli karena bukan agama saya", "Meminta ia tetap masuk kerja", "Menghindarinya selama hari raya", "Mengomentari cara ia beribadah"], "Toleransi dan kerukunan sesuai sila pertama dan ketiga."),
    K("kasus", "mudah", "Terjadi bencana besar di provinsi lain. Sikap yang mencerminkan rasa persatuan adalah ...", ["Ikut membantu sesuai kemampuan, misalnya berdonasi lewat lembaga resmi", "Tidak peduli karena jauh", "Menyebarkan foto korban tanpa izin", "Menunggu daerah sendiri terkena", "Menyalahkan pemerintah daerah setempat"], "Solidaritas nasional adalah wujud persatuan."),
    K("kasus", "sedang", "Seorang nelayan melihat kapal asing mencuri ikan di perairan Indonesia. Tindakan yang tepat adalah ...", ["Melaporkannya kepada aparat berwenang", "Mengusir kapal itu sendiri dengan kekerasan", "Membiarkannya", "Merekam lalu menjual videonya", "Ikut menangkap ikan bersama kapal itu"], "Penegakan hukum di laut adalah kewenangan aparat. Warga berperan dengan melapor."),
    K("kasus", "sulit", "Sebuah peraturan daerah dinilai bertentangan dengan undang-undang. Lembaga yang berwenang mengujinya adalah ...", ["Mahkamah Agung", "Mahkamah Konstitusi", "DPRD", "Komisi Yudisial", "Ombudsman"], "Peraturan di bawah undang-undang diuji terhadap undang-undang oleh Mahkamah Agung."),
    K("kasus", "sulit", "Sekelompok warga menilai sebuah undang-undang melanggar hak konstitusional mereka. Langkah hukum yang tepat adalah ...", ["Mengajukan uji materi ke Mahkamah Konstitusi", "Mengajukan gugatan ke Mahkamah Agung", "Meminta presiden membatalkannya", "Melapor ke Komnas HAM agar UU dicabut", "Melakukan aksi mogok nasional"], "MK berwenang menguji UU terhadap UUD (Pasal 24C)."),
    K("kasus", "sulit", "Atasan meminta Anda menaikkan nilai kontrak pengadaan untuk keuntungan pribadinya. Sikap yang mencerminkan integritas adalah ...", ["Menolak dan melaporkannya melalui saluran pengaduan resmi (whistleblowing system)", "Menurut karena perintah atasan", "Menurut tapi menyimpan bukti", "Pura-pura tidak paham", "Meminta bagian keuntungan"], "Integritas berarti menolak korupsi meskipun ditekan atasan dan melapor lewat jalur resmi."),
    K("kasus", "sedang", "Dalam forum resmi, banyak peserta memakai campuran bahasa asing yang berlebihan. Sikap yang mencerminkan kebanggaan berbahasa Indonesia adalah ...", ["Menggunakan bahasa Indonesia yang baik dan benar dalam forum resmi", "Ikut memakai bahasa asing agar terlihat modern", "Tidak berbicara sama sekali", "Menegur peserta di depan umum", "Memakai bahasa daerah"], "UU 24/2009 mewajibkan bahasa Indonesia dalam forum resmi."),
    K("kasus", "sulit", "Pemerintah membuat kebijakan yang Anda nilai merugikan masyarakat. Cara menyampaikan kritik yang sesuai nilai Pancasila adalah ...", ["Menyampaikan aspirasi secara santun lewat saluran resmi, misalnya DPR/DPRD atau unjuk rasa damai sesuai aturan", "Menyebarkan ujaran kebencian kepada pejabat", "Merusak fasilitas umum sebagai bentuk protes", "Mengajak orang tidak membayar pajak", "Diam saja karena kritik tidak ada gunanya"], "Kebebasan berpendapat dijamin Pasal 28E ayat (3), tetapi dibatasi Pasal 28J ayat (2)."),

    /* ===== TIU · Sinonim & antonim ===== */
    K("verbal", "mudah", "Sinonim kata EFEKTIF adalah ...", ["Mangkus", "Sangkil", "Tepat waktu", "Hemat", "Rajin"], "Efektif = mangkus. Efisien = sangkil (sering tertukar)."),
    K("verbal", "mudah", "Sinonim kata KENDALA adalah ...", ["Hambatan", "Tujuan", "Rencana", "Bantuan", "Peluang"], "Kendala = hambatan, rintangan."),
    K("verbal", "mudah", "Sinonim kata KONKLUSI adalah ...", ["Kesimpulan", "Pendahuluan", "Pertanyaan", "Hipotesis", "Ringkasan"], "Konklusi = kesimpulan."),
    K("verbal", "mudah", "Sinonim kata PRAKARSA adalah ...", ["Inisiatif", "Perintah", "Hasil", "Larangan", "Keputusan"], "Prakarsa = inisiatif."),
    K("verbal", "mudah", "Antonim kata FANA adalah ...", ["Baka", "Sementara", "Rapuh", "Nyata", "Semu"], "Fana (tidak kekal) lawannya baka (kekal)."),
    K("verbal", "mudah", "Antonim kata STATIS adalah ...", ["Dinamis", "Diam", "Tetap", "Stabil", "Pasif"], "Statis lawannya dinamis."),
    K("verbal", "mudah", "Antonim kata SURPLUS adalah ...", ["Defisit", "Laba", "Lebih", "Untung", "Kredit"], "Surplus (kelebihan) lawannya defisit (kekurangan)."),
    K("verbal", "mudah", "Antonim kata OPTIMIS adalah ...", ["Pesimis", "Realistis", "Egois", "Apatis", "Agresif"], "Optimis lawannya pesimis."),
    K("verbal", "sedang", "Sinonim kata NISBI adalah ...", ["Relatif", "Mutlak", "Absolut", "Pasti", "Nyata"], "Nisbi = relatif. Antonimnya mutlak/absolut."),
    K("verbal", "sedang", "Sinonim kata MUTAKHIR adalah ...", ["Terbaru", "Terakhir dalam antrean", "Kuno", "Terpenting", "Tersulit"], "Mutakhir = terbaru, terkini."),
    K("verbal", "sedang", "Sinonim kata APATIS adalah ...", ["Acuh tak acuh", "Antusias", "Pesimis", "Pemalu", "Emosional"], "Apatis = acuh tak acuh, masa bodoh."),
    K("verbal", "sedang", "Sinonim kata SPONTAN adalah ...", ["Serta-merta", "Terencana", "Lambat", "Terpaksa", "Berulang"], "Spontan = serta-merta, tanpa direncanakan."),
    K("verbal", "sedang", "Sinonim kata REDUKSI adalah ...", ["Pengurangan", "Penambahan", "Perbaikan", "Pengulangan", "Penggantian"], "Reduksi = pengurangan."),
    K("verbal", "sedang", "Sinonim kata SKEPTIS adalah ...", ["Ragu-ragu", "Yakin", "Gembira", "Teliti", "Curiga berlebihan"], "Skeptis = kurang percaya, ragu-ragu."),
    K("verbal", "sedang", "Antonim kata HETEROGEN adalah ...", ["Homogen", "Beragam", "Majemuk", "Campuran", "Kompleks"], "Heterogen (beragam) lawannya homogen (sejenis)."),
    K("verbal", "sedang", "Antonim kata EKSPLISIT adalah ...", ["Implisit", "Jelas", "Tegas", "Terbuka", "Rinci"], "Eksplisit (tersurat) lawannya implisit (tersirat)."),
    K("verbal", "sedang", "Antonim kata SPORADIS adalah ...", ["Terus-menerus", "Jarang", "Kadang-kadang", "Acak", "Sesekali"], "Sporadis = kadang-kadang ada, tidak tentu. Lawannya terus-menerus/kontinu."),
    K("verbal", "sedang", "Antonim kata RIGID adalah ...", ["Fleksibel", "Kaku", "Keras", "Tegas", "Kuat"], "Rigid = kaku. Lawannya fleksibel/luwes."),
    K("verbal", "sulit", "Sinonim kata EFISIEN adalah ...", ["Sangkil", "Mangkus", "Manjur", "Lekas", "Ampuh"], "Efisien = sangkil. Efektif = mangkus."),
    K("verbal", "sulit", "Sinonim kata INSINUASI adalah ...", ["Sindiran", "Pujian", "Ajakan", "Ancaman", "Penjelasan"], "Insinuasi = tuduhan tersembunyi, sindiran."),
    K("verbal", "sulit", "Sinonim kata ELUSIF adalah ...", ["Sukar dipahami", "Mudah ditebak", "Menonjol", "Menarik perhatian", "Berlebihan"], "Elusif = sukar dipahami, sukar ditangkap."),
    K("verbal", "sulit", "Sinonim kata TIRANI adalah ...", ["Kekuasaan yang sewenang-wenang", "Pemerintahan rakyat", "Kerajaan konstitusional", "Pemberontakan", "Anarki"], "Tirani = kekuasaan yang digunakan sewenang-wenang."),
    K("verbal", "sulit", "Antonim kata KONKRET adalah ...", ["Abstrak", "Nyata", "Jelas", "Padat", "Rinci"], "Konkret lawannya abstrak."),
    K("verbal", "sulit", "Antonim kata EKSKLUSIF adalah ...", ["Inklusif", "Istimewa", "Khusus", "Tertutup", "Terbatas"], "Eksklusif (terpisah, khusus) lawannya inklusif (terbuka, mencakup)."),
    K("verbal", "sulit", "Antonim kata PROGRESIF adalah ...", ["Regresif", "Agresif", "Produktif", "Represif", "Prospektif"], "Progresif (ke arah maju) lawannya regresif (mundur)."),

    /* ===== TIU · Analogi ===== */
    K("analogi", "mudah", "PENA : MENULIS = PISAU : ...", ["Memotong", "Tajam", "Dapur", "Besi", "Gagang"], "Alat dan fungsinya."),
    K("analogi", "mudah", "GULA : MANIS = GARAM : ...", ["Asin", "Laut", "Putih", "Dapur", "Butiran"], "Benda dan rasanya."),
    K("analogi", "mudah", "MATA : MELIHAT = TELINGA : ...", ["Mendengar", "Suara", "Kepala", "Musik", "Berbicara"], "Indra dan fungsinya."),
    K("analogi", "mudah", "PETANI : CANGKUL = NELAYAN : ...", ["Jaring", "Ikan", "Laut", "Pantai", "Perahu layar"], "Profesi dan alat kerjanya."),
    K("analogi", "mudah", "HAUS : MINUM = LELAH : ...", ["Istirahat", "Keringat", "Bekerja", "Lapar", "Tidur larut"], "Kondisi dan cara mengatasinya."),
    K("analogi", "sedang", "GURU : MURID = DOKTER : ...", ["Pasien", "Rumah sakit", "Obat", "Perawat", "Stetoskop"], "Pemberi layanan dan penerima layanannya."),
    K("analogi", "sedang", "KAPAS : BENANG = BENANG : ...", ["Kain", "Jarum", "Kapas", "Tenun", "Gulungan"], "Bahan dan hasil olahannya."),
    K("analogi", "sedang", "BULAN : BUMI = BUMI : ...", ["Matahari", "Bintang", "Planet", "Galaksi", "Mars"], "Benda langit yang mengelilingi benda langit lainnya."),
    K("analogi", "sedang", "KAYU : LEMARI = TANAH LIAT : ...", ["Gerabah", "Tanah", "Sawah", "Pasir", "Batu bata merah tua"], "Bahan baku dan produknya."),
    K("analogi", "sedang", "JAM : WAKTU = TERMOMETER : ...", ["Suhu", "Panas", "Demam", "Raksa", "Derajat"], "Alat ukur dan besaran yang diukur."),
    K("analogi", "sedang", "KECEBONG : KATAK = ULAT : ...", ["Kupu-kupu", "Daun", "Kepompong", "Serangga", "Telur"], "Tahap awal dan bentuk dewasanya."),
    K("analogi", "sulit", "PANAS : API = DINGIN : ...", ["Es", "Air", "Angin", "Salju turun", "Kulkas"], "Sifat dan benda yang paling identik dengan sifat itu."),
    K("analogi", "sulit", "ODOMETER : JARAK = BAROMETER : ...", ["Tekanan udara", "Kecepatan angin", "Suhu", "Kelembapan", "Curah hujan"], "Alat ukur dan besaran yang diukur. Kecepatan angin diukur anemometer."),
    K("analogi", "sulit", "KOMPOSER : LAGU = ARSITEK : ...", ["Rancangan bangunan", "Gedung tinggi", "Tukang", "Semen", "Kontraktor"], "Pembuat dan karya ciptaannya."),
    K("analogi", "sulit", "HAKIM : PALU = DIRIGEN : ...", ["Tongkat (baton)", "Orkestra", "Lagu", "Panggung", "Partitur"], "Profesi dan alat yang dipegangnya saat memimpin."),

    /* ===== TIU · Silogisme & logika ===== */
    K("silogisme", "mudah", "Semua ASN wajib disiplin. Budi adalah ASN. Kesimpulannya ...", ["Budi wajib disiplin", "Budi mungkin disiplin", "Semua yang disiplin adalah ASN", "Budi tidak wajib disiplin", "Tidak dapat disimpulkan"], "Semua A adalah B; X adalah A; maka X adalah B."),
    K("silogisme", "mudah", "Jika hujan, jalan basah. Hari ini jalan tidak basah. Kesimpulannya ...", ["Hari ini tidak hujan", "Hari ini hujan", "Jalan kering karena panas", "Besok hujan", "Tidak dapat disimpulkan"], "Modus tollens: p → q, bukan q, maka bukan p."),
    K("silogisme", "mudah", "Andi bekerja di kantor atau bekerja dari rumah. Andi tidak bekerja di kantor. Kesimpulannya ...", ["Andi bekerja dari rumah", "Andi tidak bekerja", "Andi cuti", "Andi bekerja di kantor", "Tidak dapat disimpulkan"], "Silogisme disjungtif: p atau q, bukan p, maka q."),
    K("silogisme", "mudah", "Semua A adalah B. Semua B adalah C. Kesimpulannya ...", ["Semua A adalah C", "Semua C adalah A", "Sebagian C bukan B", "Tidak ada A yang C", "Tidak dapat disimpulkan"], "Rantai silogisme kategoris."),
    K("silogisme", "sedang", "Jika Andi belajar, ia lulus. Andi tidak lulus. Kesimpulannya ...", ["Andi tidak belajar", "Andi belajar", "Andi belajar tapi kurang", "Andi akan lulus tahun depan", "Tidak dapat disimpulkan"], "Modus tollens."),
    K("silogisme", "sedang", "Jika harga naik, permintaan turun. Jika permintaan turun, produksi dikurangi. Kesimpulannya ...", ["Jika harga naik, produksi dikurangi", "Jika produksi dikurangi, harga naik", "Jika harga turun, produksi bertambah", "Harga naik dan produksi bertambah", "Tidak dapat disimpulkan"], "Silogisme hipotetis: p → q, q → r, maka p → r."),
    K("silogisme", "sedang", "Semua mahasiswa memiliki kartu mahasiswa. Sebagian mahasiswa bekerja paruh waktu. Kesimpulannya ...", ["Sebagian yang bekerja paruh waktu memiliki kartu mahasiswa", "Semua yang bekerja paruh waktu memiliki kartu mahasiswa", "Tidak ada yang bekerja paruh waktu memiliki kartu mahasiswa", "Semua yang memiliki kartu mahasiswa bekerja", "Tidak dapat disimpulkan"], "Mahasiswa yang bekerja paruh waktu pasti punya kartu mahasiswa."),
    K("silogisme", "sedang", "Semua dokter di rumah sakit itu berseragam putih. Rina tidak berseragam putih. Kesimpulannya ...", ["Rina bukan dokter di rumah sakit itu", "Rina dokter di rumah sakit itu", "Rina perawat", "Semua yang berseragam putih dokter", "Tidak dapat disimpulkan"], "Kalau Rina dokter di sana, pasti berseragam putih. Karena tidak, ia bukan dokter di sana."),
    K("silogisme", "sedang", "Sebagian pegawai suka membaca. Semua yang suka membaca berwawasan luas. Kesimpulannya ...", ["Sebagian pegawai berwawasan luas", "Semua pegawai berwawasan luas", "Tidak ada pegawai berwawasan luas", "Semua yang berwawasan luas adalah pegawai", "Tidak dapat disimpulkan"], "Pegawai yang suka membaca pasti berwawasan luas."),
    K("silogisme", "sedang", "Ingkaran dari pernyataan \"Semua peserta hadir\" adalah ...", ["Ada peserta yang tidak hadir", "Semua peserta tidak hadir", "Tidak ada peserta yang hadir", "Sebagian peserta hadir", "Ada peserta yang hadir"], "Ingkaran \"semua\" adalah \"ada/beberapa ... tidak\"."),
    K("silogisme", "sedang", "Pernyataan yang setara dengan \"Jika lulus SKD, maka ikut SKB\" adalah ...", ["Jika tidak ikut SKB, maka tidak lulus SKD", "Jika ikut SKB, maka lulus SKD", "Jika tidak lulus SKD, maka tidak ikut SKB", "Lulus SKD dan tidak ikut SKB", "Lulus SKD atau ikut SKB"], "Kontraposisi: p → q setara dengan bukan q → bukan p."),
    K("silogisme", "sulit", "Tidak ada kucing yang bisa terbang. Semua hewan peliharaan Rina adalah kucing. Kesimpulannya ...", ["Tidak ada peliharaan Rina yang bisa terbang", "Sebagian peliharaan Rina bisa terbang", "Semua yang tidak bisa terbang adalah kucing", "Rina tidak punya burung", "Tidak dapat disimpulkan"], "Semua peliharaan Rina kucing, dan tidak ada kucing yang bisa terbang."),
    K("silogisme", "sulit", "Semua pegawai teladan disiplin. Sebagian pegawai baru tidak disiplin. Kesimpulannya ...", ["Sebagian pegawai baru bukan pegawai teladan", "Sebagian pegawai baru adalah pegawai teladan", "Semua pegawai baru tidak teladan", "Semua yang disiplin adalah pegawai teladan", "Tidak dapat disimpulkan"], "Pegawai baru yang tidak disiplin pasti bukan pegawai teladan."),
    K("silogisme", "sulit", "Jika server down, layanan terganggu. Layanan tidak terganggu atau tim IT siaga. Tim IT tidak siaga. Kesimpulannya ...", ["Server tidak down", "Server down", "Layanan terganggu", "Tim IT lalai", "Tidak dapat disimpulkan"], "Premis 2 dan 3: layanan tidak terganggu. Lalu modus tollens dari premis 1."),
    K("silogisme", "sulit", "Jika hujan deras, jalan banjir. Hari ini jalan banjir. Kesimpulannya ...", ["Tidak dapat disimpulkan apakah hujan deras", "Hari ini hujan deras", "Hari ini tidak hujan", "Besok hujan deras", "Jalan tidak banjir"], "Jebakan: q benar tidak berarti p benar. Banjir bisa karena sebab lain."),
    K("silogisme", "sulit", "Ingkaran dari \"Ani rajin dan pintar\" adalah ...", ["Ani tidak rajin atau tidak pintar", "Ani tidak rajin dan tidak pintar", "Ani rajin atau pintar", "Ani tidak rajin tetapi pintar", "Ani pintar tetapi tidak rajin"], "Ingkaran p dan q adalah bukan p atau bukan q."),
    K("silogisme", "sulit", "Ingkaran dari \"Jika hujan, maka jalan licin\" adalah ...", ["Hujan dan jalan tidak licin", "Jika tidak hujan, maka jalan tidak licin", "Tidak hujan dan jalan licin", "Jika jalan licin, maka hujan", "Tidak hujan atau jalan licin"], "Ingkaran p → q adalah p dan bukan q."),

    /* ===== TIU · Logika analitis ===== */
    K("analitis", "mudah", "Ali lebih tinggi dari Budi. Cici lebih pendek dari Budi. Dedi lebih tinggi dari Ali. Siapa yang paling pendek?", ["Cici", "Budi", "Ali", "Dedi", "Tidak dapat ditentukan"], "Urutan dari tinggi: Dedi > Ali > Budi > Cici."),
    K("analitis", "mudah", "Jika lusa adalah hari Jumat, maka kemarin adalah hari ...", ["Selasa", "Rabu", "Kamis", "Senin", "Sabtu"], "Lusa Jumat berarti hari ini Rabu, jadi kemarin Selasa."),
    K("analitis", "mudah", "Jika A = 1, B = 2, C = 3, dan seterusnya, maka kata CAT ditulis ...", ["3 1 20", "3 1 19", "2 1 20", "3 2 20", "4 1 20"], "C = 3, A = 1, T = 20."),
    K("analitis", "mudah", "Dina lebih tua dari Eka. Eka lebih tua dari Fani. Gita lebih muda dari Fani. Siapa yang paling muda?", ["Gita", "Fani", "Eka", "Dina", "Tidak dapat ditentukan"], "Urutan dari tua: Dina > Eka > Fani > Gita."),
    K("analitis", "sedang", "Jika MEJA ditulis NFKB, maka KURSI ditulis ...", ["LVSTJ", "LVSTH", "JTQRH", "LUSTJ", "MVSTJ"], "Setiap huruf digeser satu ke depan: K→L, U→V, R→S, S→T, I→J."),
    K("analitis", "sedang", "Tanggal 1 Maret jatuh pada hari Senin. Tanggal 25 Maret jatuh pada hari ...", ["Kamis", "Rabu", "Jumat", "Selasa", "Senin"], "Selisih 24 hari. 24 ÷ 7 sisa 3. Senin + 3 hari = Kamis."),
    K("analitis", "sedang", "Empat pelari: Mira finis pertama, Ika finis sebelum Joko, dan Lala finis setelah Joko. Siapa yang finis ketiga?", ["Joko", "Ika", "Lala", "Mira", "Tidak dapat ditentukan"], "Urutan: Mira, Ika, Joko, Lala."),
    K("analitis", "sedang", "Lima orang antre. P di depan Q, Q di depan S, S di depan R, dan T paling belakang. Siapa di urutan ketiga dari depan?", ["S", "Q", "R", "P", "T"], "Urutan dari depan: P, Q, S, R, T."),
    K("analitis", "sulit", "Rapat A, B, dan C dijadwalkan Senin, Selasa, dan Rabu (satu rapat per hari). Rapat A tidak hari Senin, dan rapat C diadakan sehari setelah rapat A. Rapat B diadakan hari ...", ["Senin", "Selasa", "Rabu", "Selasa atau Rabu", "Tidak dapat ditentukan"], "C sehari setelah A dan A bukan Senin, jadi A Selasa dan C Rabu. B tersisa Senin."),
    K("analitis", "sulit", "Di sebuah kantor, semua staf IT bisa memprogram. Sebagian staf yang bisa memprogram juga bisa mendesain. Nana staf IT. Pernyataan yang PASTI benar adalah ...", ["Nana bisa memprogram", "Nana bisa mendesain", "Nana tidak bisa mendesain", "Semua yang bisa memprogram adalah staf IT", "Nana bisa memprogram dan mendesain"], "Hanya \"bisa memprogram\" yang pasti. Kemampuan mendesain Nana tidak dapat dipastikan."),
    K("analitis", "sulit", "Enam orang duduk berjajar. Rudi di ujung kiri. Sari tepat di sebelah kanan Rudi. Tono di ujung kanan. Umi tepat di sebelah kiri Tono. Vina dan Wati di antara Sari dan Umi, dengan Vina di kiri Wati. Siapa yang duduk di posisi keempat dari kiri?", ["Wati", "Vina", "Umi", "Sari", "Tono"], "Urutan dari kiri: Rudi, Sari, Vina, Wati, Umi, Tono."),
    K("analitis", "sulit", "Jika kode BUKU adalah 2-21-11-21, maka kode PENA adalah ...", ["16-5-14-1", "16-5-13-1", "15-5-14-1", "16-4-14-1", "16-5-14-2"], "Setiap huruf diganti urutannya di alfabet: P = 16, E = 5, N = 14, A = 1.")
  ];

  /* TKP: setiap pilihan punya poin. Ditulis berurutan dari 5 poin sampai 1 poin, lalu diacak saat tampil. */
  const ASPEK = { pelayanan: "Pelayanan publik", jejaring: "Jejaring kerja", sosbud: "Sosial budaya", tik: "Teknologi informasi", profesional: "Profesionalisme", radikal: "Anti-radikalisme" };
  const T = (aspek, level, q, opts, exp) => ({ topic: "tkp", aspek, level, q, options: opts, points: [5, 4, 3, 2, 1], answer: 0, exp });
  const TKP = [
    /* Pelayanan publik */
    T("pelayanan", "mudah", "Warga datang mengeluh karena layanan lambat, padahal itu bukan bagian tugas Anda. Sikap Anda ...", ["Mendengarkan keluhannya, lalu membantu menghubungkan ke petugas yang tepat", "Mendengarkan keluhannya dengan sabar", "Mengarahkannya ke loket lain", "Meminta warga menulis di kotak saran", "Mengatakan itu bukan tugas saya"], "Tetap melayani dan memberi solusi."),
    T("pelayanan", "mudah", "Seorang warga datang 10 menit sebelum jam layanan tutup untuk urusan mendesak. Sikap Anda ...", ["Melayaninya dan menyelesaikan sebisa mungkin, lalu menjelaskan langkah lanjutan bila belum selesai", "Melayaninya dengan cepat", "Memintanya datang lagi besok pagi", "Mengarahkannya ke rekan yang belum pulang", "Menolak karena hampir tutup"], "Pelayanan publik mengutamakan kebutuhan masyarakat."),
    T("pelayanan", "sedang", "Warga lansia kesulitan mengisi formulir daring di kantor Anda. Sikap Anda ...", ["Mendampinginya mengisi formulir sambil menjelaskan langkahnya", "Mengisikan formulirnya sampai selesai", "Memberinya buku panduan", "Memintanya datang bersama keluarga", "Memintanya mengisi sendiri"], "Pendampingan membantu sekaligus memberdayakan."),
    T("pelayanan", "sedang", "Warga marah-marah di loket karena berkasnya hilang. Sikap Anda ...", ["Menenangkannya, meminta maaf atas ketidaknyamanan, lalu menelusuri berkasnya", "Menenangkannya dan memintanya menunggu", "Memintanya mengurus ulang dari awal", "Memanggil petugas keamanan", "Membalas dengan nada tinggi"], "Empati dan tindakan nyata."),
    T("pelayanan", "sedang", "Anda menemukan prosedur layanan di unit Anda terlalu panjang sehingga warga sering menunggu lama. Sikap Anda ...", ["Menyusun usulan penyederhanaan prosedur dan menyampaikannya ke atasan", "Mempercepat pekerjaan saya sendiri", "Menyampaikan keluhan ke rekan", "Menunggu ada kebijakan baru", "Membiarkan karena sudah aturan"], "Perbaikan berkelanjutan lewat jalur yang tepat."),
    T("pelayanan", "sulit", "Kerabat Anda meminta didahulukan dalam antrean layanan. Sikap Anda ...", ["Menolak dengan sopan dan memintanya mengantre sesuai urutan", "Menjelaskan aturan antrean kepadanya", "Melayaninya setelah jam kerja", "Mendahulukannya sekali ini saja", "Mendahulukannya karena keluarga"], "Pelayanan adil tanpa diskriminasi."),
    T("pelayanan", "sulit", "Seorang warga memberi tips uang setelah Anda melayaninya dengan baik. Sikap Anda ...", ["Menolak dengan sopan dan menjelaskan bahwa layanan ini memang tugas saya", "Menolak dengan sopan", "Menerima lalu memasukkan ke kotak amal", "Menerima karena sukarela", "Menerima dan berharap ada lagi"], "Integritas pelayanan: tidak menerima imbalan."),
    T("pelayanan", "sulit", "Sistem antrean daring kantor Anda sering gagal sehingga warga mengeluh. Sikap Anda ...", ["Mencatat pola gangguannya, melapor ke unit TI, dan menyiapkan antrean manual sementara", "Menyiapkan antrean manual sementara", "Melapor ke unit TI", "Meminta warga mencoba lagi nanti", "Membiarkan karena urusan unit TI"], "Solusi cepat untuk warga sekaligus perbaikan masalah."),
    T("pelayanan", "sedang", "Warga bertanya tentang layanan yang tidak Anda kuasai. Sikap Anda ...", ["Mencari tahu jawabannya dari sumber yang tepat lalu menjelaskannya", "Mengarahkannya ke petugas yang menguasai", "Memberikan nomor kontak unit terkait", "Menjawab sebisanya", "Mengatakan tidak tahu"], "Tetap bertanggung jawab memberi informasi yang benar."),
    T("pelayanan", "mudah", "Ada warga penyandang disabilitas yang datang ke kantor Anda. Sikap Anda ...", ["Menanyakan bantuan apa yang ia butuhkan dan membantunya sesuai kebutuhan", "Langsung membantunya", "Mendahulukannya di antrean", "Memintanya menunggu petugas khusus", "Melayaninya seperti biasa tanpa penyesuaian"], "Layanan inklusif dimulai dari menanyakan kebutuhannya."),

    /* Jejaring kerja */
    T("jejaring", "mudah", "Anda pegawai baru di unit kerja. Sikap Anda ...", ["Aktif berkenalan dan menawarkan bantuan kepada rekan-rekan", "Berkenalan dengan rekan satu ruangan", "Menunggu diperkenalkan atasan", "Berkenalan saat ada keperluan saja", "Fokus bekerja sendiri"], "Membangun jejaring secara proaktif."),
    T("jejaring", "sedang", "Tugas Anda membutuhkan data dari unit lain yang terkenal lambat merespons. Sikap Anda ...", ["Menghubungi langsung penanggung jawabnya, menjelaskan kebutuhan dan tenggat, lalu menindaklanjuti secara berkala", "Mengirim surat resmi dan menindaklanjutinya", "Mengirim surat resmi lalu menunggu", "Meminta atasan yang menghubungi", "Mengerjakan tanpa data itu"], "Komunikasi aktif lintas unit."),
    T("jejaring", "sedang", "Ide Anda ditolak dalam rapat tim. Sikap Anda ...", ["Menerima keputusan dan mendukung ide yang dipilih", "Menerima dan mencatat masukan untuk memperbaiki ide", "Menerima tapi tidak terlibat", "Mempertahankan ide sampai rapat selesai", "Kecewa dan tidak mau memberi ide lagi"], "Kerja sama dan pengendalian diri."),
    T("jejaring", "sedang", "Rekan satu tim tidak menyelesaikan bagiannya sehingga proyek terancam terlambat. Sikap Anda ...", ["Menanyakan kendalanya dan menawarkan bantuan agar target tercapai", "Mengambil alih bagiannya", "Melaporkannya ke atasan", "Mengerjakan bagian saya saja", "Menyalahkannya di depan tim"], "Solusi bersama tanpa saling menyalahkan."),
    T("jejaring", "sulit", "Anda diminta memimpin tim lintas instansi yang anggotanya belum saling kenal. Sikap Anda ...", ["Mengadakan pertemuan awal untuk menyepakati tujuan, peran, dan cara komunikasi", "Membagi tugas sesuai keahlian", "Membuat grup pesan untuk koordinasi", "Menunggu arahan pimpinan instansi", "Mengerjakan sendiri agar cepat"], "Membangun kesepahaman sejak awal."),
    T("jejaring", "sulit", "Terjadi perbedaan pendapat tajam antara dua rekan dalam tim Anda. Sikap Anda ...", ["Mengajak keduanya berdiskusi untuk mencari titik temu berdasarkan tujuan tim", "Meminta pendapat anggota lain", "Menyerahkan ke atasan", "Mendukung pendapat yang lebih senior", "Menghindari keduanya"], "Mediasi yang berfokus pada tujuan bersama."),
    T("jejaring", "mudah", "Rekan kerja meminta bantuan saat Anda sedang tidak sibuk. Sikap Anda ...", ["Membantunya dengan senang hati", "Membantunya sambil mengajarinya", "Membantunya kalau sempat", "Menyarankannya bertanya ke orang lain", "Menolak karena bukan tugas saya"], "Kolaboratif."),
    T("jejaring", "sedang", "Anda mendapat informasi pelatihan yang bermanfaat untuk tim. Sikap Anda ...", ["Membagikan informasinya ke tim dan mengajak yang relevan ikut", "Membagikannya ke tim", "Mengikutinya sendiri", "Menyimpannya untuk nanti", "Tidak membagikannya"], "Berbagi pengetahuan memperkuat tim."),
    T("jejaring", "sulit", "Instansi Anda perlu bekerja sama dengan komunitas warga yang selama ini kritis terhadap kebijakan. Sikap Anda ...", ["Membuka dialog, mendengarkan masukan mereka, dan mengajak terlibat dalam perencanaan", "Mengundang mereka ke sosialisasi", "Mengirim surat pemberitahuan", "Bekerja sama dengan komunitas lain saja", "Menghindari mereka"], "Melibatkan pemangku kepentingan, termasuk yang kritis."),
    T("jejaring", "sedang", "Atasan meminta Anda bekerja sama dengan rekan yang pernah berselisih dengan Anda. Sikap Anda ...", ["Bekerja sama secara profesional dan fokus pada tujuan pekerjaan", "Menerima tugas dan menjaga jarak", "Meminta dipasangkan dengan orang lain", "Menerima dengan terpaksa", "Menolak tugas tersebut"], "Profesional di atas perasaan pribadi."),

    /* Sosial budaya */
    T("sosbud", "mudah", "Anda ditempatkan dalam tim yang anggotanya berbeda suku dan agama. Sikap Anda ...", ["Bekerja sama dengan semua anggota dan menghargai perbedaan", "Bekerja sama seperlunya saja", "Menyesuaikan diri jika diminta atasan", "Bekerja sendiri agar tidak ada gesekan", "Lebih nyaman dengan rekan satu daerah"], "Inklusif atas kesadaran sendiri."),
    T("sosbud", "sedang", "Anda ditempatkan di daerah dengan adat yang sangat berbeda dari daerah asal Anda. Sikap Anda ...", ["Mempelajari adat setempat dan menyesuaikan diri tanpa melanggar aturan", "Bertanya kepada warga sebelum bertindak", "Mengamati dulu tanpa ikut kegiatan", "Tetap menjalankan kebiasaan saya sendiri", "Meminta pindah tugas"], "Adaptasi budaya."),
    T("sosbud", "sedang", "Rekan kerja sering bercanda menyinggung suku tertentu. Sikap Anda ...", ["Mengingatkannya secara pribadi bahwa candaan itu bisa menyakiti orang lain", "Tidak ikut tertawa", "Mengalihkan pembicaraan", "Diam saja", "Ikut tertawa agar suasana cair"], "Menjaga sikap saling menghormati."),
    T("sosbud", "sulit", "Warga di lingkungan tempat tugas Anda mengadakan kegiatan gotong royong di hari libur. Sikap Anda ...", ["Ikut serta dan mengajak rekan pendatang lain terlibat", "Ikut serta", "Menyumbang konsumsi tanpa ikut", "Ikut kalau tidak ada acara lain", "Tidak ikut karena hari libur"], "Membaur dengan masyarakat."),
    T("sosbud", "sulit", "Dalam rapat, rekan dari daerah lain menyampaikan pendapat dengan gaya bicara yang terdengar keras bagi Anda. Sikap Anda ...", ["Memahami bahwa gaya bicara dipengaruhi budaya dan fokus pada isi pendapatnya", "Mendengarkan sampai selesai", "Menanyakan maksudnya setelah rapat", "Membalas dengan nada yang sama", "Tersinggung dan tidak menanggapi"], "Sensitivitas budaya."),
    T("sosbud", "mudah", "Kantor Anda mengadakan acara budaya dari berbagai daerah. Sikap Anda ...", ["Ikut berpartisipasi aktif dan mengenal budaya daerah lain", "Datang dan menonton", "Datang sebentar", "Datang kalau diwajibkan", "Tidak datang"], "Menghargai keberagaman."),
    T("sosbud", "sedang", "Pelanggan layanan Anda berasal dari kelompok yang sering mendapat stigma di masyarakat. Sikap Anda ...", ["Melayaninya dengan sama baiknya seperti warga lain", "Melayaninya sesuai prosedur", "Meminta rekan yang melayani", "Melayaninya dengan cepat agar segera selesai", "Menunda pelayanannya"], "Pelayanan tanpa diskriminasi."),
    T("sosbud", "sulit", "Ada usulan kegiatan kantor yang tanpa sengaja bertepatan dengan hari besar agama sebagian pegawai. Sikap Anda ...", ["Mengusulkan jadwal lain agar semua pegawai dapat ikut", "Menyampaikan hal itu kepada panitia", "Tetap ikut sesuai jadwal", "Membiarkan pegawai yang berhalangan tidak ikut", "Diam karena bukan panitia"], "Peka terhadap keberagaman."),
    T("sosbud", "mudah", "Tetangga Anda yang berbeda agama mengundang ke acara syukuran keluarga. Sikap Anda ...", ["Datang dan menghormati acaranya sesuai batas keyakinan saya", "Datang sebentar", "Mengirim ucapan selamat", "Menitip salam", "Tidak datang"], "Kerukunan bertetangga."),
    T("sosbud", "sedang", "Anda melihat rekan baru dari daerah lain kesulitan berbaur. Sikap Anda ...", ["Mengajaknya bergabung dalam kegiatan dan memperkenalkannya ke rekan lain", "Mengajaknya makan siang bersama", "Menyapanya setiap hari", "Menunggu ia mendekat sendiri", "Membiarkannya"], "Inklusif dan proaktif."),

    /* Teknologi informasi */
    T("tik", "mudah", "Atasan meminta Anda mempelajari aplikasi baru yang belum pernah Anda gunakan. Sikap Anda ...", ["Mempelajarinya aktif dan bertanya ke rekan yang paham", "Mempelajari dasar-dasarnya", "Menunggu pelatihan resmi", "Mempelajari kalau ada waktu luang", "Meminta rekan yang mengerjakan"], "Inisiatif belajar."),
    T("tik", "mudah", "Kantor beralih dari dokumen kertas ke sistem arsip digital. Sikap Anda ...", ["Mendukung dan membantu rekan yang kesulitan menggunakannya", "Menggunakan sistem baru dengan baik", "Menggunakannya sambil tetap menyimpan salinan kertas", "Menunggu semua rekan beralih lebih dulu", "Tetap memakai kertas"], "Adaptif terhadap teknologi."),
    T("tik", "sedang", "Anda menerima surel yang meminta kata sandi akun kantor dengan alasan pemeliharaan sistem. Sikap Anda ...", ["Tidak memberikannya dan melaporkan surel itu ke tim keamanan TI", "Tidak memberikannya", "Menghapus surel itu", "Menanyakan ke rekan apakah itu asli", "Memberikan kata sandi karena terlihat resmi"], "Waspada phishing dan melapor."),
    T("tik", "sedang", "Sistem informasi yang Anda kelola mengalami gangguan saat jam sibuk layanan. Sikap Anda ...", ["Segera menangani, menginformasikan dampaknya ke pengguna, lalu mendokumentasikan penyebabnya", "Menangani gangguan secepatnya", "Melaporkan ke vendor dan menunggu", "Menunggu instruksi atasan", "Menangani diam-diam agar tidak ketahuan"], "Tanggap, transparan, dan belajar dari kejadian."),
    T("tik", "sulit", "Anda melihat banyak pekerjaan berulang di unit Anda yang sebenarnya bisa diotomatisasi. Sikap Anda ...", ["Membuat purwarupa sederhana dan mengusulkannya ke atasan disertai perkiraan manfaatnya", "Mengusulkan ide otomatisasi ke atasan", "Mengotomatisasi pekerjaan saya sendiri", "Menyampaikannya ke rekan", "Membiarkan karena sudah biasa"], "Inovasi dengan bukti manfaat."),
    T("tik", "sulit", "Rekan meminta Anda meminjamkan akun sistem kepegawaian karena aksesnya bermasalah. Sikap Anda ...", ["Menolak dengan sopan dan membantunya melapor ke admin agar aksesnya diperbaiki", "Menolak dengan sopan", "Mengerjakan tugasnya memakai akun saya", "Meminjamkan sebentar sambil diawasi", "Meminjamkan akun"], "Menjaga keamanan akun dan data."),
    T("tik", "sedang", "Data pribadi warga tersimpan di laptop kantor Anda. Sikap Anda ...", ["Menyimpannya di sistem resmi yang aman dan tidak menyalinnya ke perangkat pribadi", "Mengunci laptop dengan kata sandi", "Menyimpannya di flashdisk sebagai cadangan", "Mengirimkannya ke surel pribadi agar aman", "Membiarkannya di desktop"], "Perlindungan data pribadi."),
    T("tik", "mudah", "Kantor menggunakan aplikasi rapat daring untuk koordinasi. Sikap Anda ...", ["Memanfaatkannya secara efektif dan menyiapkan perangkat sebelum rapat", "Menggunakannya saat diperlukan", "Menggunakannya dengan bantuan rekan", "Lebih memilih rapat tatap muka", "Menghindari rapat daring"], "Memanfaatkan TIK untuk efektivitas kerja."),
    T("tik", "sulit", "Anda menemukan celah keamanan pada sistem informasi milik instansi Anda. Sikap Anda ...", ["Melaporkannya segera ke penanggung jawab sistem dengan rincian yang jelas, tanpa menyebarkannya", "Melaporkannya ke atasan", "Mencatatnya untuk dilaporkan nanti", "Mencoba memperbaikinya sendiri tanpa izin", "Membagikannya di media sosial"], "Pengungkapan yang bertanggung jawab."),
    T("tik", "sedang", "Rekan yang lebih senior kesulitan menggunakan aplikasi baru. Sikap Anda ...", ["Menawarkan diri mengajarinya dengan sabar", "Membuatkan panduan singkat", "Membantunya saat diminta", "Mengerjakan bagiannya", "Membiarkannya"], "Berbagi pengetahuan."),

    /* Profesionalisme */
    T("profesional", "sedang", "Atasan memberi tugas mendadak dengan tenggat besok, padahal pekerjaan Anda masih banyak. Sikap Anda ...", ["Menerima, menyusun prioritas, dan berkomunikasi dengan atasan bila ada kendala", "Menerima dan lembur menyelesaikan semuanya", "Menerima dan menunda pekerjaan lama tanpa memberi tahu", "Menerima lalu mengerjakan seadanya", "Menolak karena pekerjaan sudah banyak"], "Tanggung jawab, prioritas, dan komunikasi."),
    T("profesional", "sedang", "Rekan kerja meminta Anda menandatangani daftar hadir atas namanya karena ia terlambat. Sikap Anda ...", ["Menolak dengan sopan dan menyarankannya melapor ke atasan", "Menolak dan menasihatinya agar tidak terlambat lagi", "Menolak tanpa penjelasan", "Menandatanganinya sekali ini saja", "Menandatanganinya karena kasihan"], "Integritas."),
    T("profesional", "sulit", "Anda dipindahkan ke unit yang pekerjaannya sangat berbeda dari bidang Anda. Sikap Anda ...", ["Menerima dan mempelajari tugas baru sambil meminta bimbingan", "Menerima dan belajar sendiri", "Menerima dan menunggu arahan", "Menerima dengan berat hati", "Mengajukan keberatan"], "Adaptif dan proaktif."),
    T("profesional", "sulit", "Atasan meminta Anda mengubah data laporan agar target terlihat tercapai. Sikap Anda ...", ["Menolak dengan sopan, menjelaskan risikonya, dan menawarkan laporan apa adanya disertai rencana perbaikan", "Menolak dengan sopan", "Menolak lalu melapor ke inspektorat tanpa bicara dengan atasan", "Mengubah sedikit saja", "Mengikuti karena perintah atasan"], "Jujur, santun, dan memberi solusi."),
    T("profesional", "mudah", "Anda melakukan kesalahan yang menyebabkan laporan terlambat. Sikap Anda ...", ["Mengakui kesalahan, segera memperbaikinya, dan mencegah terulang", "Mengakui kesalahan dan memperbaikinya", "Memperbaikinya diam-diam", "Menjelaskan bahwa banyak faktor penyebab", "Menyalahkan rekan lain"], "Akuntabel."),
    T("profesional", "mudah", "Pekerjaan Anda selesai lebih cepat dari jadwal. Sikap Anda ...", ["Memeriksa ulang hasilnya, lalu menawarkan bantuan atau mengerjakan tugas berikutnya", "Mengerjakan tugas berikutnya", "Melaporkannya ke atasan", "Beristirahat sambil menunggu tugas baru", "Pulang lebih awal"], "Inisiatif dan kualitas kerja."),
    T("profesional", "sedang", "Anda mendapat kritik keras dari atasan atas hasil kerja Anda. Sikap Anda ...", ["Menerima kritik, meminta penjelasan bagian yang perlu diperbaiki, lalu memperbaikinya", "Menerima kritik dan memperbaikinya", "Menerima kritik dengan kecewa", "Menjelaskan alasan hasil kerja saya", "Tersinggung dan membela diri"], "Terbuka terhadap masukan."),
    T("profesional", "sulit", "Ada kesempatan tugas belajar S2, tetapi beban kerja tim Anda sedang tinggi. Sikap Anda ...", ["Mendaftar sambil menyusun rencana serah terima pekerjaan agar tim tetap berjalan", "Mendiskusikannya dengan atasan", "Mendaftar tahun depan", "Mendaftar tanpa memikirkan tim", "Tidak mendaftar"], "Pengembangan diri dengan tetap bertanggung jawab."),
    T("profesional", "sedang", "Anda diminta menghadiri rapat yang bentrok dengan tenggat pekerjaan penting. Sikap Anda ...", ["Mengomunikasikan bentrokan itu ke atasan dan menawarkan solusi, misalnya diwakilkan atau meminta notulen", "Hadir rapat lalu lembur", "Hadir rapat dan menunda pekerjaan", "Tidak hadir rapat tanpa kabar", "Hadir sambil mengerjakan pekerjaan lain"], "Komunikasi dan solusi."),
    T("profesional", "mudah", "Jam kerja dimulai pukul 07.30, tetapi kantor jarang memeriksa kehadiran. Sikap Anda ...", ["Tetap datang tepat waktu dan siap bekerja", "Datang tepat waktu", "Datang sebelum atasan datang", "Datang sedikit terlambat", "Datang sesukanya"], "Disiplin tanpa diawasi."),

    /* Anti-radikalisme */
    T("radikal", "sulit", "Anda melihat rekan menyebarkan konten yang mengajak membenci kelompok tertentu dan menolak Pancasila di grup kantor. Sikap Anda ...", ["Mengingatkannya baik-baik dan melapor ke atasan atau pihak berwenang bila berlanjut", "Mengingatkannya secara pribadi", "Keluar dari grup", "Ikut menanggapi dengan emosi", "Mengabaikannya"], "Tegas, santun, dan sesuai prosedur."),
    T("radikal", "mudah", "Anda menemukan akun media sosial yang menyebarkan ajakan kekerasan atas nama agama. Sikap Anda ...", ["Melaporkan akun itu ke platform dan pihak berwenang", "Melaporkan akun itu ke platform", "Memblokir akun itu", "Mengabaikannya", "Membagikannya agar orang lain waspada"], "Melapor lewat jalur resmi tanpa ikut menyebarkan."),
    T("radikal", "sedang", "Kerabat Anda mulai menutup diri dan menganggap kelompok lain sebagai musuh setelah mengikuti kajian tertutup. Sikap Anda ...", ["Mendekatinya dengan sabar, mengajaknya berdiskusi, dan melibatkan tokoh agama yang moderat", "Mengajaknya berdiskusi", "Memberi tahu keluarganya", "Menjauhinya", "Mengejeknya"], "Pendekatan persuasif."),
    T("radikal", "sedang", "Di lingkungan rumah, ada orang baru yang sering mengajak warga menolak hormat bendera. Sikap Anda ...", ["Mengajak warga berdiskusi dan melaporkannya ke ketua RT atau pihak berwenang", "Melaporkannya ke ketua RT", "Menolak ajakannya", "Mengabaikannya", "Mengusirnya beramai-ramai"], "Menjaga nilai kebangsaan lewat jalur yang benar."),
    T("radikal", "sulit", "Seseorang menawarkan beasiswa luar negeri dengan syarat Anda mengikuti organisasi yang menolak NKRI. Sikap Anda ...", ["Menolak tegas dan melaporkannya ke pihak berwenang", "Menolak tegas", "Menolak dengan halus", "Menerima beasiswanya tanpa ikut kegiatan", "Menerimanya"], "NKRI adalah harga mati, tanpa kompromi."),
    T("radikal", "mudah", "Teman Anda menyebut pemerintah sebagai \"thaghut\" yang harus dilawan dengan kekerasan. Sikap Anda ...", ["Menolak pandangannya dan menjelaskan bahwa perbedaan diselesaikan lewat jalur demokratis", "Menolak pandangannya", "Mengalihkan pembicaraan", "Mendengarkan tanpa menanggapi", "Setuju dengannya"], "Menolak kekerasan dan menjunjung jalur konstitusional."),
    T("radikal", "sedang", "Di kantor beredar selebaran yang mengajak mengganti dasar negara. Sikap Anda ...", ["Mengamankan selebaran dan melaporkannya ke atasan atau pihak berwenang", "Melaporkannya ke atasan", "Membuang selebarannya", "Membiarkannya", "Membagikannya ke rekan"], "Mencegah penyebaran paham anti-Pancasila."),
    T("radikal", "sulit", "Anda diminta menjadi pembicara di acara pemuda tentang toleransi, padahal Anda kurang percaya diri berbicara di depan umum. Sikap Anda ...", ["Menerima dan mempersiapkan materi dengan baik, termasuk meminta masukan rekan", "Menerima dan berbicara seadanya", "Menyarankan rekan lain yang lebih mahir", "Menerima lalu membatalkan", "Menolak"], "Ikut aktif menyebarkan nilai toleransi."),
    T("radikal", "sedang", "Anak tetangga sering menonton video yang memuat ujaran kebencian terhadap kelompok lain. Sikap Anda ...", ["Membicarakannya dengan orang tuanya dan mengenalkan konten yang lebih positif", "Memberi tahu orang tuanya", "Menasihati anak itu langsung", "Membiarkan karena bukan anak saya", "Memarahi anak itu"], "Pencegahan dimulai dari keluarga dan lingkungan."),
    T("radikal", "mudah", "Saat diskusi, rekan menyatakan hanya kelompoknya yang paling benar dan kelompok lain harus dimusuhi. Sikap Anda ...", ["Menanggapi dengan tenang bahwa perbedaan harus dihormati dalam bingkai Bhinneka Tunggal Ika", "Menyampaikan ketidaksetujuan", "Diam saja", "Pergi dari diskusi", "Membalas dengan merendahkan kelompoknya"], "Menjunjung toleransi.")
  ];
  BANK.push(...TKP);

  /* ---------- Komposisi latihan harian (porsi TIU diperbesar) ---------- */
  const NUMERIC = ["persen", "pecahan", "deret", "perbandingan", "pekerjaan", "kecepatan", "untungrugi", "rataRata", "umur", "bunga"];
  const TIU_NON = ["verbal", "analogi", "silogisme", "analitis"];
  const TWK = ["pancasila", "uud", "amandemen", "sejarah", "bhinneka", "kasus"];
  const LABEL = { persen: "Persentase", pecahan: "Pecahan", deret: "Deret angka", perbandingan: "Perbandingan", pekerjaan: "Soal pekerjaan", kecepatan: "Kecepatan & jarak", untungrugi: "Untung-rugi", rataRata: "Rata-rata", umur: "Soal umur", bunga: "Bunga tabungan", verbal: "Sinonim & antonim", analogi: "Analogi", silogisme: "Silogisme", analitis: "Logika analitis", pancasila: "Pancasila", uud: "UUD 1945", amandemen: "Amandemen & lembaga", sejarah: "Sejarah & NKRI", bhinneka: "Bela negara & nasionalisme", kasus: "Studi kasus TWK", tkp: "TKP" };
  const GROUP = t => NUMERIC.includes(t) || TIU_NON.includes(t) ? "TIU" : t === "tkp" ? "TKP" : "TWK";

  function topicsFor(f) {
    const t = [];
    if (/pecahan/.test(f)) t.push("pecahan"); if (/persen/.test(f)) t.push("persen");
    if (/deret/.test(f)) t.push("deret"); if (/perbandingan/.test(f)) t.push("perbandingan");
    if (/soal cerita/.test(f)) t.push("pekerjaan", "umur"); if (/kecepatan/.test(f)) t.push("kecepatan");
    if (/untung/.test(f)) t.push("untungrugi", "bunga"); if (/campuran/.test(f)) t.push("rataRata", "umur", "bunga", "deret");
    if (/silogisme|logika/.test(f)) t.push("silogisme", "analitis"); if (/verbal|sinonim/.test(f)) t.push("verbal", "analogi");
    if (/Pancasila/.test(f)) t.push("pancasila"); if (/UUD/.test(f) && !/amandemen/.test(f)) t.push("uud");
    if (/amandemen|lembaga/.test(f)) t.push("amandemen"); if (/sejarah|NKRI/.test(f)) t.push("sejarah");
    if (/Bhinneka|bela negara|integritas/.test(f)) t.push("bhinneka");
    return [...new Set(t)];
  }
  const phaseOf = day => parseInt(day.p, 10) || 1;
  function levelsFor(phase, i) {
    const seq = phase === 1 ? ["mudah", "mudah", "sedang", "sedang", "sulit"] : phase === 2 ? ["mudah", "sedang", "sedang", "sulit", "sulit"] : ["sedang", "sulit", "sulit", "sulit", "sedang"];
    return seq[i % seq.length];
  }
  const allowed = phase => phase === 1 ? ["mudah", "sedang"] : phase === 2 ? ["mudah", "sedang", "sulit"] : ["sedang", "sulit"];
  const orderCache = {};
  function ordered(key, pool) { return orderCache[key] || (orderCache[key] = shuffle(rng(hash("urut|" + key)), pool)); }

  /* Ambil soal bank secara bergiliran supaya hari berikutnya dapat soal berbeda. */
  const counters = {};
  function fromBank(topic, phase, pos, aspek) {
    const key = topic + (aspek ? ":" + aspek : "") + ":" + phase;
    let pool = BANK.filter(b => b.topic === topic && (!aspek || b.aspek === aspek) && allowed(phase).includes(b.level));
    if (!pool.length) pool = BANK.filter(b => b.topic === topic && (!aspek || b.aspek === aspek));
    const list = ordered(key, pool);
    if (pos == null) { pos = counters[key] || 0; counters[key] = pos + 1; } /* giliran berurutan sepanjang jadwal */
    return list[pos % list.length];
  }
  function dress(base, seedKey) {
    const r = rng(hash(seedKey)), order = shuffle(r, base.options.map((_, k) => k));
    return { ...base, options: order.map(k => base.options[k]), answer: order.indexOf(base.answer), points: base.points ? order.map(k => base.points[k]) : undefined };
  }

  /* Soal latihan untuk satu hari. idx = urutan hari dalam jadwal (0, 1, 2, ...). */
  /* Kalau jadwal lengkap tersedia, semua hari dibangun sekali secara berurutan supaya soal bank bergiliran rata. */
  let built = null, planRef = null, weakSec = "TIU";
  /* Ganti jadwal (dibuat dari profil) + bagian terlemah. Porsi soal harian mengikuti bagian terlemah. */
  const MIX = {
    TIU: { full: { num: 5, non: 2, twk: 3, tkp: 2 }, short: { num: 3, non: 1, twk: 1, tkp: 1 } },
    TWK: { full: { num: 3, non: 1, twk: 6, tkp: 2 }, short: { num: 2, non: 1, twk: 2, tkp: 1 } },
    TKP: { full: { num: 3, non: 1, twk: 3, tkp: 5 }, short: { num: 2, non: 1, twk: 1, tkp: 2 } }
  };
  function setPlan(plan, weak) { planRef = plan; weakSec = MIX[weak] ? weak : "TIU"; built = null; }
  function forDay(day, idx) {
    const P = planRef || root.PLAN || (typeof PLAN !== "undefined" ? PLAN : null);
    if (!built && P && P.some(p => p.d === (day && day.d))) {
      built = {}; Object.keys(counters).forEach(k => delete counters[k]);
      P.forEach((p, i) => { built[p.d] = makeDay(p, i, true); });
    }
    if (built && day && built[day.d]) return built[day.d];
    return makeDay(day, idx, false);
  }
  function makeDay(day, idx, seq) {
    if (!day || day.t === "Istirahat") return { topics: [], questions: [] };
    idx = idx == null ? hash(day.d) % 60 : idx;
    const ph = phaseOf(day), dayT = topicsFor(day.f);
    const short = day.t === "Tryout" || day.t === "Opsional";
    const plan = MIX[weakSec][short ? "short" : "full"];
    const dNum = dayT.filter(t => NUMERIC.includes(t)), dNon = dayT.filter(t => TIU_NON.includes(t)), dTwk = dayT.filter(t => TWK.includes(t));
    const slots = [];
    for (let i = 0; i < plan.num; i++) slots.push(i < plan.num - 1 && dNum.length ? dNum[i % dNum.length] : NUMERIC[(idx * 3 + i) % NUMERIC.length]);
    for (let i = 0; i < plan.non; i++) slots.push(dNon.length ? dNon[i % dNon.length] : TIU_NON[(idx * 2 + i) % TIU_NON.length]);
    for (let i = 0; i < plan.twk; i++) slots.push(i === plan.twk - 1 && plan.twk > 1 ? "kasus" : dTwk.length && i < 2 ? dTwk[i % dTwk.length] : TWK[(idx * 2 + i) % (TWK.length - 1)]);
    for (let i = 0; i < plan.tkp; i++) slots.push("tkp");
    const aspekKeys = Object.keys(ASPEK), seen = {}, out = [];
    slots.forEach((topic, i) => {
      const k = seen[topic] = (seen[topic] || 0) + 1;
      let q;
      if (GEN[topic]) q = GEN[topic](rng(hash(day.d + topic + i)), levelsFor(ph, i));
      else if (topic === "tkp") { const asp = aspekKeys[(idx * 2 + k - 1) % aspekKeys.length]; q = dress(fromBank("tkp", ph, seq ? null : idx + k - 1, asp), day.d + "tkp" + i); }
      else q = dress(fromBank(topic, ph, seq ? null : idx * 2 + k - 1), day.d + topic + i);
      q.id = "v3:" + day.d + "#" + i + ":" + (hash(q.q) % 46656).toString(36); q.group = GROUP(topic);
      q.topicLabel = topic === "tkp" ? ASPEK[q.aspek] : LABEL[topic] || topic;
      out.push(q);
    });
    return { topics: [...new Set(out.map(q => q.topicLabel))], questions: out };
  }

  root.SKDQuiz = { MIX, setPlan, forDay, topicsFor, LABEL, BANK, GEN };
  if (typeof module !== "undefined") module.exports = root.SKDQuiz;
})(typeof window !== "undefined" ? window : globalThis);
