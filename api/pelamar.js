// Vercel Serverless Function: GET /api/pelamar
// Mengambil tabel "Jumlah Pelamar dan Submit CPNS 2026 per Instansi" dari rekrutmencpns.id/formasi
// lalu mengembalikannya sebagai JSON. Hasil di-cache 30 menit di edge Vercel.
// Data asli bersumber dari infografis BKN; situs sumber bukan situs resmi pemerintah.

const SOURCE = "https://rekrutmencpns.id/formasi";

const strip = (s) =>
  s.replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

// Angka format Indonesia: "146.865" -> 146865, "0,9" -> 0.9, "44%" -> 44
const num = (s) => {
  if (s == null) return null;
  const m = String(s).match(/-?[\d.]+(?:,\d+)?/);
  if (!m) return null;
  return Number(m[0].replace(/\./g, "").replace(",", "."));
};

function parse(html) {
  const tables = html.match(/<table[\s\S]*?<\/table>/gi) || [];
  const table = tables.find((t) => /instansi/i.test(t) && /submit/i.test(t) && /(ketat|rasio)/i.test(t));
  if (!table) throw new Error("Tabel pelamar tidak ditemukan di halaman sumber");

  const rows = [];
  for (const tr of table.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
    const cells = (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map(strip);
    if (cells.length < 6 || /instansi/i.test(cells[1] || "")) continue;
    // Kolom: # | Instansi | Kebutuhan | Pelamar | Submit | % Submit | Ketatnya
    const [no, instansi, kebutuhan, pelamar, submit, persen, ketat = ""] = cells;
    if (!instansi || num(kebutuhan) == null) continue;
    const status = (ketat.match(/^(Sangat longgar|Sangat ketat|Longgar|Sedang|Ketat)/i) || [""])[0];
    rows.push({
      no: num(no),
      instansi,
      kebutuhan: num(kebutuhan),
      pelamar: num(pelamar),
      submit: num(submit),
      persenSubmit: num(persen),
      rasio: num(ketat.replace(status, "")),
      status: status || null,
    });
  }
  if (!rows.length) throw new Error("Tabel ditemukan tapi tidak ada baris yang bisa dibaca");

  const text = strip(html);
  const asOf = (text.match(/Data hingga ([^.]+?\d{2}[.:]\d{2} WIB)/i) || [])[1] || null;
  const tot = (label) => num((text.match(new RegExp("([\\d.]+)\\s*" + label, "i")) || [])[1]);
  return {
    source: SOURCE,
    asOf,
    totalPelamar: tot("total pelamar"),
    totalSubmit: tot("total submit"),
    fetchedAt: new Date().toISOString(),
    rows,
  };
}

module.exports = async (req, res) => {
  try {
    const r = await fetch(SOURCE, {
      headers: { "User-Agent": "Mozilla/5.0 (dashboard belajar pribadi)", Accept: "text/html" },
    });
    if (!r.ok) throw new Error("Sumber merespons HTTP " + r.status);
    const data = parse(await r.text());
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
    res.status(200).json(data);
  } catch (e) {
    res.setHeader("Cache-Control", "s-maxage=300");
    res.status(502).json({ error: String(e.message || e), source: SOURCE });
  }
};

module.exports.parse = parse;
