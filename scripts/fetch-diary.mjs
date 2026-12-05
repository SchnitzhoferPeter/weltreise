/* Liest die Liste der Tagebuch-Einträge aus der Trip-Seite auf FindPenguins.
   Läuft im Positions-Job etwa alle 30 Minuten. Ergebnis: out/tagebuch.json mit Kennung, Titel, Datum, Ort und
   Anzahl der Fotos und dem Dateinamen des Titelbilds je Eintrag. Texte und Fotos werden NICHT kopiert – die App zeigt jeden Eintrag über die
   offizielle Einbettung von FindPenguins (findpenguins.com/embed/<nutzer>/footprint/<kennung>).

   Quelle: Feld "liste" in data/tagebuch.json (Trip-Seite ohne Freigabeschlüssel). FindPenguins hat dafür keine
   Schnittstelle; gelesen wird die normale Seite. Ändert sich deren Aufbau, bleibt die letzte gute Liste stehen. */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.OUT_DIR || "out";
const readJson = (file, fallback) => { try{ return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback; }catch(e){ return fallback; } };
const cfg = readJson(join(ROOT, "data/tagebuch.json"), {});
const m = /^https:\/\/findpenguins\.com\/([0-9a-z]{6,30})\/trip\/[0-9a-z-]{3,80}$/i.exec(cfg.liste || "");
if(!m){ console.log("Keine Trip-Seite in data/tagebuch.json (Feld liste) – nichts zu tun."); process.exit(0); }
const user = m[1];

const unescape = s => String(s).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&nbsp;/g, " ")
  .replace(/&([a-z]+);/gi, (all, n) => ({auml:"ä", ouml:"ö", uuml:"ü", Auml:"Ä", Ouml:"Ö", Uuml:"Ü", szlig:"ß", eacute:"é", egrave:"è", agrave:"à", aacute:"á", iacute:"í", oacute:"ó", uacute:"ú", ntilde:"ñ", ccedil:"ç", atilde:"ã", otilde:"õ", ecirc:"ê", ocirc:"ô", acirc:"â"}[n] || all));
const plain = s => unescape(String(s).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function parse(html){
  return html.split(/<li class="footprint[ "]/).slice(1).map(block => {
    const id = (/data-id="([0-9a-z-]{10,60})"/.exec(block) || [])[1];
    const title = /<h[12][^>]*class="headline"[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/.exec(block) || /<h[12][^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/.exec(block);
    const date = (/class="flag-n-date"[^>]*content="(\d{4}-\d{2}-\d{2})/.exec(block) || [])[1];
    const place = /class="flag-n-date"[^>]*>([\s\S]*?)<\/span>/.exec(block);
    const photos = new Set([...block.matchAll(/data-filename="([^"]+)"/g)].map(x => x[1])).size;
    if(!id || !date) return null;
    /* „3. Dezember in Portugal“ / „1. Dezember, Atlantischer Ozean“ → Land oder Seegebiet */
    const where = place ? plain(place[1]).replace(/^.*?(?:\sin\s+|,\s*)/, "") : "";
    /* Titelbild: nur der Dateiname. Die App lädt das Vorschaubild direkt von FindPenguins (für die Fotomarke auf der Karte). */
    const cover = (/data-filename="([0-9a-z]{6,40})\.(?:jpe?g|png|webp)"/i.exec(block) || [])[1] || "";
    return {id, title: title ? plain(title[1]).slice(0, 120) : "", date, ort: where.slice(0, 80), fotos: photos, bild: cover};
  }).filter(Boolean);
}
async function get(url){
  const r = await fetch(url, {headers: {"User-Agent": "weltreise-tagebuch/1.0", "Accept-Language": "de"}, signal: AbortSignal.timeout(25000)});
  if(!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

const file = `${OUT}/tagebuch.json`;
const before = readJson(file, {entries: []});
const seen = new Map();
let error = "";
try{
  for(let page = 1; page <= 40; page++){
    const list = parse(await get(page === 1 ? cfg.liste : `${cfg.liste}?more=1&page=${page}`));
    const fresh = list.filter(e => !seen.has(e.id));
    fresh.forEach(e => seen.set(e.id, e));
    if(!fresh.length) break;
  }
}catch(e){ error = e.message || String(e); }

let entries = [...seen.values()].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
/* Nichts gelesen, obwohl es schon Einträge gab: Seite gestört oder umgebaut – die letzte gute Liste behalten */
if(!entries.length && (before.entries || []).length){
  entries = before.entries;
  error = error || "Trip-Seite lieferte keine Einträge – Aufbau geändert?";
}
mkdirSync(OUT, {recursive: true});
writeFileSync(file, JSON.stringify({checked: new Date().toISOString(), error: error || null, user, entries}, null, 1) + "\n");
console.log(error ? `Tagebuch: ${error}; ${entries.length} Einträge behalten.` : `Tagebuch: ${entries.length} Einträge gelesen.`);
