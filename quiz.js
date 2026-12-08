/* Bank soal + generator soal hitungan. Semua soal dibuat untuk latihan, bukan soal resmi SKD. */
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
  };

  /* ---------- Bank soal tetap (TWK, verbal, logika) ---------- */
  const Q = (topic, level, q, options, answer, exp) => ({ topic, level, q, options, answer, exp });
  const BANK = [
    // Pancasila
    Q("pancasila", "mudah", "Lambang sila ketiga Pancasila adalah ...", ["Bintang", "Rantai", "Pohon beringin", "Kepala banteng", "Padi dan kapas"], 2, "Sila ketiga (Persatuan Indonesia) dilambangkan pohon beringin."),
    Q("pancasila", "mudah", "Pancasila sebagai dasar negara tercantum dalam ...", ["Batang Tubuh UUD 1945 Pasal 1", "Pembukaan UUD 1945 alinea keempat", "Pembukaan UUD 1945 alinea pertama", "Ketetapan MPR", "Piagam Jakarta"], 1, "Rumusan Pancasila yang sah tercantum dalam Pembukaan UUD 1945 alinea keempat."),
    Q("pancasila", "sedang", "Hari Lahir Pancasila diperingati setiap tanggal ...", ["1 Oktober", "18 Agustus", "22 Juni", "1 Juni", "17 Agustus"], 3, "1 Juni, merujuk pidato Soekarno di sidang BPUPKI 1 Juni 1945. 1 Oktober adalah Hari Kesaktian Pancasila."),
    Q("pancasila", "sedang", "Rumusan Pancasila yang sah ditetapkan oleh PPKI pada tanggal ...", ["17 Agustus 1945", "18 Agustus 1945", "1 Juni 1945", "22 Juni 1945", "29 Mei 1945"], 1, "PPKI mengesahkan UUD 1945 beserta Pembukaannya (memuat Pancasila) pada 18 Agustus 1945."),
    Q("pancasila", "sedang", "Panitia Sembilan yang merumuskan Piagam Jakarta diketuai oleh ...", ["Mohammad Hatta", "Mohammad Yamin", "Soekarno", "Radjiman Wedyodiningrat", "Soepomo"], 2, "Panitia Sembilan diketuai Soekarno dan menghasilkan Piagam Jakarta pada 22 Juni 1945."),
    Q("pancasila", "sulit", "Perubahan sila pertama Piagam Jakarta menjadi \"Ketuhanan Yang Maha Esa\" dilakukan demi ...", ["Menyesuaikan dengan konstitusi negara lain", "Menjaga persatuan bangsa yang majemuk", "Memenuhi permintaan pemerintah Jepang", "Mempercepat proklamasi", "Menghapus peran agama dalam negara"], 1, "Perubahan diusulkan melalui Mohammad Hatta setelah ada keberatan dari wakil Indonesia timur, demi menjaga persatuan seluruh bangsa."),
    Q("pancasila", "sulit", "Sikap yang paling mencerminkan sila kedua Pancasila adalah ...", ["Mengutamakan musyawarah dalam rapat", "Mengakui persamaan derajat, hak, dan kewajiban setiap manusia", "Bangga menggunakan produk dalam negeri", "Bekerja keras untuk kemajuan bersama", "Menjalankan ibadah sesuai agamanya"], 1, "Sila kedua: Kemanusiaan yang adil dan beradab. Musyawarah = sila 4, cinta produk dalam negeri = sila 3, kerja keras untuk kemajuan bersama = sila 5, ibadah = sila 1."),
    // UUD
    Q("uud", "mudah", "\"Negara Indonesia adalah negara hukum\" tercantum dalam UUD 1945 pasal ...", ["Pasal 1 ayat (1)", "Pasal 1 ayat (2)", "Pasal 1 ayat (3)", "Pasal 27 ayat (1)", "Pasal 28D ayat (1)"], 2, "Pasal 1 ayat (3). Ayat (1): negara kesatuan berbentuk republik; ayat (2): kedaulatan di tangan rakyat."),
    Q("uud", "mudah", "Hak setiap warga negara untuk mendapat pendidikan diatur dalam UUD 1945 pasal ...", ["Pasal 29 ayat (2)", "Pasal 31 ayat (1)", "Pasal 33 ayat (3)", "Pasal 30 ayat (1)", "Pasal 27 ayat (2)"], 1, "Pasal 31 ayat (1): setiap warga negara berhak mendapat pendidikan."),
    Q("uud", "sedang", "\"Bumi dan air dan kekayaan alam yang terkandung di dalamnya dikuasai oleh negara dan dipergunakan untuk sebesar-besar kemakmuran rakyat\" adalah bunyi pasal ...", ["Pasal 33 ayat (1)", "Pasal 33 ayat (3)", "Pasal 34 ayat (1)", "Pasal 23 ayat (1)", "Pasal 28H ayat (1)"], 1, "Pasal 33 ayat (3) UUD 1945."),
    Q("uud", "sedang", "Menurut Pasal 7 UUD 1945, presiden dan wakil presiden memegang jabatan selama ...", ["5 tahun dan dapat dipilih kembali tanpa batas", "5 tahun dan dapat dipilih kembali dalam jabatan yang sama hanya untuk satu kali masa jabatan", "4 tahun dan dapat dipilih kembali dua kali", "7 tahun tanpa dapat dipilih kembali", "5 tahun dan dapat dipilih kembali dua kali"], 1, "Pasal 7 hasil amandemen pertama membatasi presiden maksimal dua periode."),
    Q("uud", "sulit", "Ketentuan UUD 1945 yang menyatakan khusus tentang bentuk NKRI tidak dapat dilakukan perubahan terdapat pada ...", ["Pasal 1 ayat (1)", "Pasal 37 ayat (5)", "Pasal 18 ayat (1)", "Pasal 25A", "Pasal 36A"], 1, "Pasal 37 ayat (5): khusus mengenai bentuk Negara Kesatuan Republik Indonesia tidak dapat dilakukan perubahan."),
    Q("uud", "sulit", "\"Tiap-tiap warga negara berhak dan wajib ikut serta dalam usaha pertahanan dan keamanan negara\" diatur dalam ...", ["Pasal 27 ayat (3)", "Pasal 30 ayat (1)", "Pasal 30 ayat (2)", "Pasal 28J ayat (1)", "Pasal 27 ayat (1)"], 1, "Pasal 30 ayat (1). Pasal 27 ayat (3) mengatur hak dan kewajiban ikut serta dalam upaya pembelaan negara, bunyinya berbeda."),
    // Amandemen & lembaga
    Q("amandemen", "mudah", "UUD 1945 diamandemen sebanyak ...", ["2 kali", "3 kali", "4 kali", "5 kali", "6 kali"], 2, "Empat kali: 1999, 2000, 2001, 2002."),
    Q("amandemen", "mudah", "Lembaga yang berwenang mengubah dan menetapkan UUD adalah ...", ["DPR", "Presiden", "Mahkamah Konstitusi", "MPR", "DPD"], 3, "Pasal 3 ayat (1): MPR berwenang mengubah dan menetapkan UUD."),
    Q("amandemen", "sedang", "Lembaga negara yang dihapus melalui amandemen UUD 1945 adalah ...", ["Badan Pemeriksa Keuangan", "Dewan Pertimbangan Agung", "Komisi Yudisial", "Mahkamah Agung", "Dewan Perwakilan Daerah"], 1, "DPA dihapus pada amandemen keempat. KY, DPD, dan MK justru lahir lewat amandemen."),
    Q("amandemen", "sedang", "Kewenangan menguji undang-undang terhadap UUD dimiliki oleh ...", ["Mahkamah Agung", "Mahkamah Konstitusi", "Komisi Yudisial", "DPR", "MPR"], 1, "MK menguji UU terhadap UUD. MA menguji peraturan di bawah UU terhadap UU."),
    Q("amandemen", "sulit", "Lembaga yang berwenang mengusulkan pengangkatan hakim agung adalah ...", ["Mahkamah Konstitusi", "DPR", "Komisi Yudisial", "Presiden", "Mahkamah Agung"], 2, "Pasal 24B: Komisi Yudisial berwenang mengusulkan pengangkatan hakim agung."),
    Q("amandemen", "sulit", "Pemilihan presiden dan wakil presiden secara langsung oleh rakyat diatur dalam UUD 1945 hasil amandemen pada pasal ...", ["Pasal 6", "Pasal 6A", "Pasal 7", "Pasal 7A", "Pasal 8"], 1, "Pasal 6A ayat (1), hasil amandemen ketiga (2001)."),
    // Sejarah & NKRI
    Q("sejarah", "mudah", "Sumpah Pemuda diikrarkan pada tanggal ...", ["20 Mei 1908", "28 Oktober 1928", "17 Agustus 1945", "1 Juni 1945", "10 November 1945"], 1, "28 Oktober 1928 pada Kongres Pemuda II."),
    Q("sejarah", "mudah", "Berdirinya Budi Utomo diperingati sebagai ...", ["Hari Sumpah Pemuda", "Hari Pahlawan", "Hari Kebangkitan Nasional", "Hari Pendidikan Nasional", "Hari Kesaktian Pancasila"], 2, "Budi Utomo berdiri 20 Mei 1908, diperingati sebagai Hari Kebangkitan Nasional."),
    Q("sejarah", "sedang", "Ketua BPUPKI adalah ...", ["Ir. Soekarno", "Drs. Mohammad Hatta", "Dr. K.R.T. Radjiman Wedyodiningrat", "Mr. Soepomo", "Mr. Mohammad Yamin"], 2, "Ketua BPUPKI: Radjiman Wedyodiningrat. Ketua PPKI: Soekarno."),
    Q("sejarah", "sedang", "Naskah proklamasi diketik oleh ...", ["Mohammad Hatta", "Sayuti Melik", "Achmad Soebardjo", "Sukarni", "Fatmawati"], 1, "Sayuti Melik mengetik naskah proklamasi dari tulisan tangan Soekarno."),
    Q("sejarah", "sulit", "Dekrit Presiden 5 Juli 1959 berisi, antara lain ...", ["Pembentukan negara RIS", "Berlakunya kembali UUD 1945 dan tidak berlakunya UUDS 1950", "Pembubaran DPR hasil Pemilu 1955 secara permanen tanpa pengganti", "Penetapan Pancasila sebagai asas tunggal", "Pengesahan Konstitusi RIS"], 1, "Dekrit memberlakukan kembali UUD 1945, mencabut UUDS 1950, dan membubarkan Konstituante."),
    Q("sejarah", "sulit", "Deklarasi Djuanda 1957 berkaitan dengan ...", ["Pembentukan ASEAN", "Konsep wilayah perairan Indonesia sebagai satu kesatuan (wawasan nusantara)", "Pembebasan Irian Barat", "Konferensi Asia Afrika", "Penyerahan kedaulatan dari Belanda"], 1, "Deklarasi Djuanda (13 Desember 1957) menyatakan laut di antara pulau-pulau Indonesia sebagai bagian wilayah NKRI."),
    Q("sejarah", "sulit", "Konstitusi yang berlaku di Indonesia pada periode 1950–1959 adalah ...", ["UUD 1945", "Konstitusi RIS", "UUDS 1950", "Piagam Jakarta", "UUD 1945 hasil amandemen"], 2, "UUDS 1950 berlaku 17 Agustus 1950 sampai Dekrit 5 Juli 1959. Konstitusi RIS berlaku 1949–1950."),
    // Bhinneka, bela negara, integritas
    Q("bhinneka", "mudah", "Semboyan Bhinneka Tunggal Ika berasal dari kitab ...", ["Negarakertagama", "Sutasoma", "Pararaton", "Arjunawiwaha", "Bharatayudha"], 1, "Kitab Sutasoma karya Mpu Tantular."),
    Q("bhinneka", "mudah", "Empat pilar kebangsaan yang disosialisasikan MPR adalah Pancasila, UUD 1945, NKRI, dan ...", ["Sumpah Pemuda", "Wawasan Nusantara", "Bhinneka Tunggal Ika", "Ketahanan Nasional", "Proklamasi"], 2, "Empat pilar: Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika."),
    Q("bhinneka", "sedang", "Huruf \"H\" dalam nilai dasar ASN BerAKHLAK adalah ...", ["Hormat", "Harmonis", "Hemat", "Handal", "Humanis"], 1, "BerAKHLAK: Berorientasi pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif."),
    Q("bhinneka", "sedang", "Contoh bela negara non-fisik bagi pegawai negeri adalah ...", ["Mengikuti wajib militer", "Bekerja jujur dan menolak korupsi", "Menjaga perbatasan", "Membeli senjata", "Mengikuti latihan perang"], 1, "Bela negara non-fisik dilakukan lewat profesi: jujur, disiplin, menolak korupsi."),
    Q("bhinneka", "sulit", "Seorang rekanan memberi Anda bingkisan berisi uang setelah proyeknya Anda proses. Sikap yang paling tepat adalah ...", ["Menerima karena proyek sudah selesai", "Menerima lalu membagi ke rekan satu tim", "Menolak dengan sopan dan melaporkannya sesuai ketentuan gratifikasi", "Menerima tapi tidak memakainya", "Mengembalikan setengahnya"], 2, "Pemberian terkait jabatan termasuk gratifikasi. Sikap berintegritas: tolak, dan bila sudah terlanjur diterima, laporkan sesuai ketentuan."),
    Q("bhinneka", "sulit", "Wawasan nusantara adalah ...", ["Konsep pertahanan wilayah laut", "Cara pandang bangsa Indonesia tentang diri dan lingkungannya dengan mengutamakan persatuan", "Kebijakan luar negeri bebas aktif", "Konsep pembagian wilayah otonomi daerah", "Doktrin pertahanan rakyat semesta"], 1, "Wawasan nusantara: cara pandang dan sikap bangsa tentang diri dan lingkungannya, mengutamakan persatuan dan kesatuan wilayah."),
    // Verbal
    Q("verbal", "mudah", "Sinonim kata EFEKTIF adalah ...", ["Sangkil", "Mangkus", "Tepat waktu", "Hemat", "Rajin"], 1, "Efektif = mangkus. Efisien = sangkil (sering tertukar)."),
    Q("verbal", "mudah", "Antonim kata FANA adalah ...", ["Sementara", "Baka", "Rapuh", "Nyata", "Semu"], 1, "Fana (tidak kekal) lawannya baka (kekal)."),
    Q("verbal", "mudah", "Antonim kata STATIS adalah ...", ["Diam", "Tetap", "Dinamis", "Stabil", "Pasif"], 2, "Statis (tidak bergerak) lawannya dinamis."),
    Q("verbal", "sedang", "Sinonim kata NISBI adalah ...", ["Mutlak", "Relatif", "Absolut", "Pasti", "Nyata"], 1, "Nisbi = relatif. Antonimnya mutlak/absolut."),
    Q("verbal", "sedang", "Sinonim kata MUTAKHIR adalah ...", ["Terakhir dalam antrean", "Terbaru", "Kuno", "Terpenting", "Tersulit"], 1, "Mutakhir = terbaru, terkini."),
    Q("verbal", "sedang", "PENA : MENULIS = PISAU : ...", ["Tajam", "Dapur", "Memotong", "Besi", "Gagang"], 2, "Hubungan alat dan fungsinya."),
    Q("verbal", "sedang", "Sinonim kata APATIS adalah ...", ["Antusias", "Acuh tak acuh", "Pesimis", "Pemalu", "Emosional"], 1, "Apatis = acuh tak acuh, masa bodoh."),
    Q("verbal", "sulit", "Sinonim kata EFISIEN adalah ...", ["Mangkus", "Sangkil", "Manjur", "Lekas", "Ampuh"], 1, "Efisien = sangkil. Efektif = mangkus."),
    Q("verbal", "sulit", "PANAS : API = DINGIN : ...", ["Air", "Es", "Angin", "Salju turun", "Kulkas"], 1, "Sifat dan benda yang paling identik dengan sifat itu: api panas, es dingin."),
    Q("verbal", "sulit", "Antonim kata KONKRET adalah ...", ["Nyata", "Abstrak", "Jelas", "Padat", "Rinci"], 1, "Konkret (nyata, berwujud) lawannya abstrak."),
    // Silogisme / logika
    Q("silogisme", "mudah", "Semua ASN wajib disiplin. Budi adalah ASN. Kesimpulannya ...", ["Budi mungkin disiplin", "Budi wajib disiplin", "Semua yang disiplin adalah ASN", "Budi tidak wajib disiplin", "Tidak dapat disimpulkan"], 1, "Semua A adalah B; X adalah A; maka X adalah B."),
    Q("silogisme", "mudah", "Jika hujan, jalan basah. Hari ini jalan tidak basah. Kesimpulannya ...", ["Hari ini hujan", "Hari ini tidak hujan", "Jalan kering karena panas", "Besok hujan", "Tidak dapat disimpulkan"], 1, "Modus tollens: p → q, bukan q, maka bukan p."),
    Q("silogisme", "sedang", "Jika Andi belajar, ia lulus. Andi tidak lulus. Kesimpulannya ...", ["Andi belajar", "Andi tidak belajar", "Andi belajar tapi kurang", "Andi akan lulus tahun depan", "Tidak dapat disimpulkan"], 1, "Modus tollens: kalau tidak lulus, berarti tidak belajar."),
    Q("silogisme", "sedang", "Jika harga naik, permintaan turun. Jika permintaan turun, produksi dikurangi. Kesimpulannya ...", ["Jika produksi dikurangi, harga naik", "Jika harga naik, produksi dikurangi", "Jika harga turun, produksi bertambah", "Harga naik dan produksi bertambah", "Tidak dapat disimpulkan"], 1, "Silogisme hipotetis: p → q, q → r, maka p → r."),
    Q("silogisme", "sedang", "Semua mahasiswa memiliki kartu mahasiswa. Sebagian mahasiswa bekerja paruh waktu. Kesimpulannya ...", ["Semua yang bekerja paruh waktu memiliki kartu mahasiswa", "Sebagian yang bekerja paruh waktu memiliki kartu mahasiswa", "Tidak ada yang bekerja paruh waktu memiliki kartu mahasiswa", "Semua yang memiliki kartu mahasiswa bekerja", "Tidak dapat disimpulkan"], 1, "Mahasiswa yang bekerja paruh waktu pasti punya kartu mahasiswa, jadi sebagian pekerja paruh waktu memiliki kartu mahasiswa."),
    Q("silogisme", "sulit", "Tidak ada kucing yang bisa terbang. Semua hewan peliharaan Rina adalah kucing. Kesimpulannya ...", ["Sebagian peliharaan Rina bisa terbang", "Tidak ada peliharaan Rina yang bisa terbang", "Semua yang tidak bisa terbang adalah kucing", "Rina tidak punya burung", "Tidak dapat disimpulkan"], 1, "Semua peliharaan Rina kucing, dan tidak ada kucing yang bisa terbang."),
    Q("silogisme", "sulit", "Semua pegawai teladan disiplin. Sebagian pegawai baru tidak disiplin. Kesimpulannya ...", ["Sebagian pegawai baru adalah pegawai teladan", "Sebagian pegawai baru bukan pegawai teladan", "Semua pegawai baru tidak teladan", "Semua yang disiplin adalah pegawai teladan", "Tidak dapat disimpulkan"], 1, "Pegawai baru yang tidak disiplin pasti bukan pegawai teladan, jadi sebagian pegawai baru bukan pegawai teladan."),
    Q("silogisme", "sulit", "Jika server down, layanan terganggu. Layanan tidak terganggu atau tim IT siaga. Tim IT tidak siaga. Kesimpulannya ...", ["Server down", "Server tidak down", "Layanan terganggu", "Tim IT lalai", "Tidak dapat disimpulkan"], 1, "Dari premis 2 dan 3: layanan tidak terganggu. Dengan modus tollens dari premis 1: server tidak down.")
  ];

  /* TKP: setiap pilihan punya poin 1–5 */
  const T = (level, q, opts, exp) => ({ topic: "tkp", level, q, options: opts.map(o => o[0]), points: opts.map(o => o[1]), answer: opts.findIndex(o => o[1] === 5), exp });
  const TKP = [
    T("mudah", "Atasan meminta Anda mempelajari aplikasi baru yang belum pernah Anda gunakan. Sikap Anda ...", [["Mempelajarinya aktif dan bertanya ke rekan yang paham", 5], ["Menunggu pelatihan resmi", 3], ["Meminta rekan yang mengerjakan", 1], ["Mempelajari kalau ada waktu luang", 2], ["Mempelajari dasar-dasarnya saja", 4]], "Aspek teknologi informasi: inisiatif belajar mendapat nilai tertinggi."),
    T("mudah", "Warga datang mengeluh karena layanan lambat, padahal itu bukan bagian tugas Anda. Sikap Anda ...", [["Mengarahkannya ke loket lain", 3], ["Mendengarkan keluhannya, lalu membantu menghubungkan ke petugas yang tepat", 5], ["Mengatakan itu bukan tugas saya", 1], ["Meminta warga menulis di kotak saran", 2], ["Mendengarkan keluhan tanpa tindak lanjut", 4]], "Aspek pelayanan publik: tetap melayani dan memberi solusi."),
    T("sedang", "Anda ditempatkan dalam tim yang anggotanya berbeda suku dan agama. Sikap Anda ...", [["Bekerja sama dengan semua anggota dan menghargai perbedaan", 5], ["Lebih nyaman dengan rekan satu daerah", 1], ["Bekerja sendiri agar tidak ada gesekan", 2], ["Menyesuaikan diri jika diminta atasan", 3], ["Bekerja sama seperlunya saja", 4]], "Aspek sosial budaya: inklusif atas kesadaran sendiri."),
    T("sedang", "Atasan memberi tugas mendadak dengan tenggat besok, padahal pekerjaan Anda masih banyak. Sikap Anda ...", [["Menolak karena pekerjaan sudah banyak", 1], ["Menerima lalu mengerjakan seadanya", 2], ["Menerima, menyusun prioritas, dan berkomunikasi dengan atasan bila ada kendala", 5], ["Menerima dan menunda pekerjaan lama tanpa memberi tahu", 3], ["Menerima dan lembur menyelesaikan semuanya", 4]], "Aspek profesionalisme: tanggung jawab + prioritas + komunikasi."),
    T("sedang", "Rekan kerja meminta Anda menandatangani daftar hadir atas namanya karena ia terlambat. Sikap Anda ...", [["Menandatanganinya karena kasihan", 1], ["Menolak dengan sopan dan menyarankannya melapor ke atasan", 5], ["Menolak tanpa penjelasan", 3], ["Menandatanganinya sekali ini saja", 2], ["Menolak dan menasihatinya agar tidak terlambat lagi", 4]], "Aspek integritas: menolak kecurangan secara santun dan memberi solusi."),
    T("sedang", "Ide Anda ditolak dalam rapat tim. Sikap Anda ...", [["Kecewa dan tidak mau memberi ide lagi", 1], ["Menerima keputusan dan mendukung ide yang dipilih", 5], ["Mempertahankan ide sampai rapat selesai", 2], ["Menerima tapi tidak terlibat", 3], ["Menerima dan mencatat masukan untuk memperbaiki ide", 4]], "Aspek kerja sama dan pengendalian diri."),
    T("sulit", "Anda melihat rekan menyebarkan konten yang mengajak membenci kelompok tertentu dan menolak Pancasila di grup kantor. Sikap Anda ...", [["Mengabaikannya", 1], ["Ikut menanggapi dengan emosi", 2], ["Keluar dari grup", 3], ["Mengingatkannya baik-baik dan melapor ke atasan atau pihak berwenang bila berlanjut", 5], ["Mengingatkannya secara pribadi", 4]], "Aspek anti-radikalisme: tegas, santun, dan sesuai prosedur."),
    T("sulit", "Sistem informasi yang Anda kelola mengalami gangguan saat jam sibuk layanan. Sikap Anda ...", [["Menunggu instruksi atasan", 2], ["Segera menangani, menginformasikan dampaknya ke pengguna, lalu mendokumentasikan penyebabnya", 5], ["Menangani diam-diam agar tidak ketahuan", 1], ["Menangani gangguan secepatnya", 4], ["Melaporkan ke vendor dan menunggu", 3]], "Aspek profesionalisme dan pelayanan: tanggap, transparan, dan belajar dari kejadian."),
    T("sulit", "Anda dipindahkan ke unit yang pekerjaannya sangat berbeda dari bidang Anda. Sikap Anda ...", [["Mengajukan keberatan", 1], ["Menerima dengan berat hati", 2], ["Menerima dan mempelajari tugas baru sambil meminta bimbingan", 5], ["Menerima dan menunggu arahan", 3], ["Menerima dan belajar sendiri", 4]], "Aspek adaptasi: menerima perubahan secara positif dan proaktif belajar."),
    T("sulit", "Atasan meminta Anda mengubah data laporan agar target terlihat tercapai. Sikap Anda ...", [["Mengikuti karena perintah atasan", 1], ["Mengubah sedikit saja", 2], ["Menolak dengan sopan, menjelaskan risikonya, dan menawarkan laporan apa adanya disertai rencana perbaikan", 5], ["Menolak lalu melapor ke inspektorat tanpa bicara dengan atasan", 3], ["Menolak dengan sopan", 4]], "Aspek integritas: jujur, tetap santun, dan memberi solusi.")
  ];
  BANK.push(...TKP);

  /* ---------- Pemetaan fokus jadwal ke topik ---------- */
  const NUMERIC = ["persen", "pecahan", "deret", "perbandingan", "pekerjaan", "kecepatan", "untungrugi"];
  const LABEL = { persen: "Persentase", pecahan: "Pecahan", deret: "Deret angka", perbandingan: "Perbandingan", pekerjaan: "Soal pekerjaan", kecepatan: "Kecepatan & jarak", untungrugi: "Untung-rugi", pancasila: "Pancasila", uud: "UUD 1945", amandemen: "Amandemen & lembaga", sejarah: "Sejarah & NKRI", bhinneka: "Bhinneka, bela negara, integritas", verbal: "TIU verbal", silogisme: "Silogisme", tkp: "TKP" };
  const GROUP = t => NUMERIC.includes(t) || t === "verbal" || t === "silogisme" ? "TIU" : t === "tkp" ? "TKP" : "TWK";

  function topicsFor(f) {
    const t = [];
    if (/pecahan/.test(f)) t.push("pecahan"); if (/persen/.test(f)) t.push("persen");
    if (/deret/.test(f)) t.push("deret"); if (/perbandingan/.test(f)) t.push("perbandingan");
    if (/soal cerita/.test(f)) t.push("pekerjaan"); if (/kecepatan/.test(f)) t.push("kecepatan");
    if (/untung/.test(f)) t.push("untungrugi"); if (/silogisme/.test(f)) t.push("silogisme");
    if (/verbal|sinonim/.test(f)) t.push("verbal"); if (/Pancasila/.test(f)) t.push("pancasila");
    if (/UUD/.test(f) && !/amandemen/.test(f)) t.push("uud"); if (/amandemen|lembaga/.test(f)) t.push("amandemen");
    if (/sejarah|NKRI/.test(f)) t.push("sejarah"); if (/Bhinneka|bela negara|integritas/.test(f)) t.push("bhinneka");
    if (/TKP/.test(f)) t.push("tkp"); if (/hitung cepat/.test(f) && !t.some(x => NUMERIC.includes(x))) t.push("pecahan");
    if (/campuran/.test(f)) t.push("persen", "deret", "perbandingan", "kecepatan", "untungrugi");
    return [...new Set(t)];
  }
  function levelsFor(phase, i) {
    const p = parseInt(phase, 10) || 1;
    const seq = p === 1 ? ["mudah", "mudah", "sedang", "sedang", "sulit"] : p === 2 ? ["mudah", "sedang", "sedang", "sulit", "sulit"] : ["sedang", "sulit", "sulit", "sulit", "sedang"];
    return seq[i % seq.length];
  }

  /* Soal latihan untuk satu hari dalam jadwal. */
  function forDay(day, n) {
    if (!day || day.t === "Istirahat") return { topics: [], questions: [] };
    let topics = topicsFor(day.f), count = n || 10;
    if (day.t === "Tryout") { topics = ["deret", "perbandingan", "verbal", "pancasila", "tkp"]; count = n || 5; }
    else if (day.t === "Opsional" || /Buku kesalahan|ringan/.test(day.f) || !topics.length) { topics = ["persen", "deret", "silogisme", "uud", "sejarah", "tkp", "verbal", "kecepatan"]; count = n || (day.t === "Opsional" ? 5 : 10); }
    const r = rng(hash(day.d + "|v1"));
    const out = [], used = new Set();
    for (let i = 0; i < count; i++) {
      const topic = topics[i % topics.length], level = levelsFor(day.p, i);
      let q = null;
      if (GEN[topic]) q = GEN[topic](rng(hash(day.d + topic + i)), level);
      else {
        let pool = BANK.filter(b => b.topic === topic && b.level === level && !used.has(b.q));
        if (!pool.length) pool = BANK.filter(b => b.topic === topic && !used.has(b.q));
        if (!pool.length) pool = BANK.filter(b => b.topic === topic);
        const base = pool[(hash(day.d + topic + i) + i) % pool.length];
        used.add(base.q);
        const order = shuffle(r, base.options.map((_, k) => k));
        q = { ...base, options: order.map(k => base.options[k]), answer: order.indexOf(base.answer), points: base.points ? order.map(k => base.points[k]) : undefined };
      }
      q.id = day.d + "#" + i; q.group = GROUP(topic); q.topicLabel = LABEL[topic] || topic;
      out.push(q);
    }
    return { topics: topics.map(t => LABEL[t] || t), questions: out };
  }

  root.SKDQuiz = { forDay, topicsFor, LABEL, BANK, GEN };
  if (typeof module !== "undefined") module.exports = root.SKDQuiz;
})(typeof window !== "undefined" ? window : globalThis);
