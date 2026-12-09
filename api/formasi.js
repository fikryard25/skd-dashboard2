// Vercel Serverless Function
//   GET /api/formasi                -> daftar instansi CPNS 2026 dari filter di rekrutmencpns.id/formasi
//   GET /api/formasi?instansi=Nama  -> jabatan yang dibuka di instansi itu (nama + jumlah formasi kalau ada)
// Di-cache 12 jam di edge Vercel. Kalau gagal, dashboard memakai daftar cadangan di data.js.
const BASE = "https://rekrutmencpns.id/formasi";
const dec = s => s.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ");
const clean = s => dec(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const num = s => { const m = String(s || "").match(/\d[\d.]*/); return m ? Number(m[0].replace(/\./g, "")) : null; };

function parseInstansi(html) {
  const out = new Set();
  const sel = (html.match(/<select[^>]*instansi[\s\S]*?<\/select>/i) || [""])[0];
  for (const m of sel.matchAll(/<option[^>]*value="([^"]*)"[^>]*>([\s\S]*?)<\/option>/gi)) { const v = clean(m[2]) || dec(m[1]); if (m[1] && v && !/semua|pilih/i.test(v)) out.add(v); }
  for (const m of html.matchAll(/[?&]instansi=([^"&#]+)/g)) { try { out.add(decodeURIComponent(m[1].replace(/\+/g, " ")).trim()); } catch (e) {} }
  for (const m of html.matchAll(/<option[^>]*>([^<]*(?:Kementerian|Badan|Pemerintah|Lembaga|Komisi|Mahkamah|Sekretariat)[^<]*)<\/option>/gi)) out.add(clean(m[1]));
  return [...out].filter(x => x.length > 3 && x.length < 120).sort((a, b) => a.localeCompare(b, "id"));
}

function parseJabatan(html) {
  const i = html.search(/Jabatan yang Dibuka/i);
  const part = i >= 0 ? html.slice(i, i + 60000) : html;
  const out = new Map();
  for (const m of part.matchAll(/<a[^>]*href="[^"]*\/formasi\/jabatan\/[^"]+"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const t = clean(m[1]); if (!t) continue;
    const name = t.replace(/\s*\d[\d.]*\s*(formasi|kebutuhan|lowongan)?\s*$/i, "").trim();
    if (name && !out.has(name)) out.set(name, num((t.match(/(\d[\d.]*)\s*(formasi|kebutuhan|lowongan)?\s*$/i) || [])[1]));
  }
  return [...out].map(([nama, jumlah]) => ({ nama, jumlah }));
}

module.exports = async (req, res) => {
  const instansi = (req.query && req.query.instansi) || "";
  const url = instansi ? `${BASE}?instansi=${encodeURIComponent(instansi).replace(/%20/g, "+")}` : BASE;
  try {
    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (dashboard belajar SKD)" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const html = await r.text();
    const data = instansi ? { instansi, jabatan: parseJabatan(html) } : { instansi: parseInstansi(html) };
    res.setHeader("Cache-Control", "s-maxage=43200, stale-while-revalidate=86400");
    res.status(200).json({ source: url, fetchedAt: new Date().toISOString(), ...data });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
};
module.exports.parseInstansi = parseInstansi;
module.exports.parseJabatan = parseJabatan;
