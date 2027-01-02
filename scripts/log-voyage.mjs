/* Logbuch der Reise: hält je Stunde fest, wo das Schiff war und wie Wetter und See dort waren.
   Läuft im Positions-Job bei jedem Durchgang; Arbeit fällt nur an, wenn eine Stunde fehlt.

   out/spur.json     alle echten Meldungen der Reise (höchstens eine je 10 Minuten) – die tatsächlich gefahrene Spur
   out/logbuch.json  je Stunde: Position, Fahrt, Kurs, Herkunft der Position, Wetter, Seegang

   Position einer Stunde: nächste echte Meldung (±40 Min.), sonst zwischen zwei Meldungen gemittelt (Lücke bis 3 Std.),
   sonst im Hafen der Liegeplatz, sonst die Fahrplan-Schätzung entlang des Seewegs. Die Herkunft steht dabei (q).
   Wetter und Seegang: Open-Meteo für genau diesen Ort und diese Stunde (Modellwerte, keine Messung an Bord).
   Fehlende Stunden – auch die vor dem Start des Logbuchs – werden nachgetragen, höchstens einige Tage je Lauf.

   Zum Testen: NOW=2026-12-05T08:00:00Z, NO_FETCH=1 (kein Wetter abrufen). */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const U = require(join(ROOT, "unterwegs.js"));
const OUT = process.env.OUT_DIR || "out";
const NOW = process.env.NOW ? Date.parse(process.env.NOW) : Date.now();
const H = 3600000;
const DAYS_PER_RUN = 3;                     /* so viele Tage Wetter werden je Lauf höchstens nachgetragen */
const MAX_TRIES = 200;                      /* danach gilt das Wetter einer Stunde als nicht beschaffbar */
const BACKOFF_MS = 30 * 60000;              /* nach einem Fehler (z. B. Tageslimit bei Open-Meteo) so lange nicht neu fragen */
const readJson = (file, fallback) => { try{ return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback; }catch(e){ return fallback; } };

/* ---------- Fahrplan aus index.html (wie in notify-highlights.mjs) ---------- */
function loadCalls(){
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const m = /const CALLS = \[([\s\S]*?)\n\];/.exec(html);
  const s = /const START = Date\.UTC\((\d+),\s*(\d+),\s*(\d+)\)/.exec(html);
  if(!m || !s) throw new Error("CALLS oder START in index.html nicht gefunden");
  const calls = new Function("return [" + m[1] + "]")();
  const start = Date.UTC(+s[1], +s[2], +s[3]);
  const offset = (ms, tz) => {
    const p = {};
    new Intl.DateTimeFormat("en-US", {timeZone: tz, hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit"}).formatToParts(new Date(ms)).forEach(x => p[x.type] = x.value);
    return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, p.hour === "24" ? 0 : +p.hour, +p.minute, +p.second) - ms) / 60000);
  };
  const zoned = (day, hhmm, tz) => {
    if(!hhmm) return null;
    const naive = start + (day - 1) * 86400000 + (+hhmm.slice(0, 2)) * H + (+hhmm.slice(3)) * 60000;
    const ms = naive - offset(naive, tz) * 60000;
    return naive - offset(ms, tz) * 60000;
  };
  calls.forEach(c => { c.arrUtc = zoned(c.d1, c.arr, c.tz); c.depUtc = zoned(c.d2, c.dep, c.tz); });
  return calls;
}
const calls = loadCalls();
const plan = U.build(calls, readJson(join(ROOT, "data/unterwegs.json"), {legs: []}));
const T0 = calls[0].depUtc, T1 = calls[calls.length - 1].arrUtc;
const r4 = x => Math.round(x * 1e4) / 1e4, r1 = x => x === null || x === undefined || !Number.isFinite(+x) ? null : Math.round(+x * 10) / 10;

/* Wo war das Schiff laut Fahrplan? */
function scheduled(t){
  for(let i = 0; i < calls.length; i++){
    const c = calls[i];
    if(c.arrUtc && c.depUtc && t >= c.arrUtc && t < c.depUtc) return {lat: c.lat, lon: c.lon, sog: 0, cog: null, q: "hafen"};
    const b = calls[i + 1];
    if(b && c.depUtc && b.arrUtc && t >= c.depUtc && t < b.arrUtc){
      const f = (t - c.depUtc) / (b.arrUtc - c.depUtc), p = U.along(plan, i, f);
      const nm = plan.paths[i] ? plan.paths[i].total : U.distNm(c.lat, c.lon, b.lat, b.lon);
      if(p) return {lat: p.lat, lon: p.lon, sog: nm / ((b.arrUtc - c.depUtc) / H), cog: p.cog, q: "plan"};
      return {lat: c.lat + (b.lat - c.lat) * f, lon: c.lon + (b.lon - c.lon) * f, sog: nm / ((b.arrUtc - c.depUtc) / H), cog: U.bearingDeg(c.lat, c.lon, b.lat, b.lon), q: "plan"};
    }
  }
  const c = t < T0 ? calls[0] : calls[calls.length - 1];
  return {lat: c.lat, lon: c.lon, sog: 0, cog: null, q: "hafen"};
}

/* ---------- Spur: echte Meldungen sammeln ---------- */
mkdirSync(OUT, {recursive: true});
let spur = readJson(`${OUT}/spur.json`, null) || readJson(join(ROOT, "data/logbuch-spur.json"), []);
spur = spur.filter(f => Array.isArray(f) && Number.isFinite(f[0]) && Number.isFinite(f[1]) && Number.isFinite(f[2]) && f[0] >= T0 - 6 * H).sort((a, b) => a[0] - b[0]);
const fix = readJson(`${OUT}/position.json`, null);
if(fix && Number.isFinite(fix.lat) && Number.isFinite(fix.lon)){
  const t = Date.parse(fix.timestamp || "");
  const last = spur[spur.length - 1];
  if(Number.isFinite(t) && t >= T0 - 6 * H && t <= NOW + 10 * 60000 && (!last || t - last[0] >= 10 * 60000))
    spur.push([t, r4(fix.lat), r4(fix.lon), r1(fix.sog), Number.isFinite(fix.cog) ? Math.round(fix.cog) : null]);
}
writeFileSync(`${OUT}/spur.json`, JSON.stringify(spur) + "\n");

/* Position zu einem Zeitpunkt */
function positionAt(t){
  let lo = -1;
  for(let i = 0; i < spur.length && spur[i][0] <= t; i++) lo = i;
  const a = lo >= 0 ? spur[lo] : null, b = lo + 1 < spur.length ? spur[lo + 1] : null;
  const near = [a, b].filter(Boolean).sort((x, y) => Math.abs(x[0] - t) - Math.abs(y[0] - t))[0];
  if(near && Math.abs(near[0] - t) <= 40 * 60000) return {lat: near[1], lon: near[2], sog: near[3], cog: near[4], q: "ais"};
  if(a && b && b[0] - a[0] <= 3 * H){
    const f = (t - a[0]) / (b[0] - a[0]), nm = U.distNm(a[1], a[2], b[1], b[2]);
    return {lat: a[1] + (b[1] - a[1]) * f, lon: a[2] + (b[2] - a[2]) * f, sog: nm / ((b[0] - a[0]) / H), cog: nm > 0.2 ? U.bearingDeg(a[1], a[2], b[1], b[2]) : null, q: "ais~"};
  }
  return scheduled(t);
}

/* ---------- Logbuch: fehlende Stunden anlegen ---------- */
const book = readJson(`${OUT}/logbuch.json`, null) || {v: 1, slots: []};
const have = new Map(book.slots.map(s => [s.h, s]));
const firstH = Math.ceil(T0 / H), lastH = Math.floor(Math.min(NOW, T1) / H);
let added = 0;
for(let h = firstH; h <= lastH; h++){
  if(have.has(h)) continue;
  const p = positionAt(h * H);
  have.set(h, {h, p: [r4(p.lat), r4(p.lon)], v: [r1(p.sog), p.cog === null || p.cog === undefined ? null : Math.round(p.cog)], q: p.q});
  added++;
}
/* Eine Stunde, die bisher nur geschätzt war, wird durch eine spätere echte Meldung ersetzt (Wetter dann neu) */
for(const s of have.values()){
  if(s.q !== "plan") continue;
  const p = positionAt(s.h * H);
  if(p.q === "plan") continue;
  const moved = U.distNm(s.p[0], s.p[1], p.lat, p.lon);
  s.p = [r4(p.lat), r4(p.lon)]; s.v = [r1(p.sog), p.cog === null || p.cog === undefined ? null : Math.round(p.cog)]; s.q = p.q;
  if(moved > 15){ delete s.w; delete s.s; delete s.n; }
}

/* ---------- Wetter und Seegang nachtragen ---------- */
const W_VARS = "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,pressure_msl,cloud_cover,precipitation";
const S_VARS = "wave_height,wave_period,wave_direction,swell_wave_height,sea_surface_temperature";
const day = h => new Date(h * H).toISOString().slice(0, 10);
async function getJson(url){
  const r = await fetch(url, {signal: AbortSignal.timeout(30000)});
  const j = await r.json().catch(() => null);
  if(!r.ok || !j || j.error) throw new Error(j && j.reason ? j.reason : `HTTP ${r.status}`);
  return Array.isArray(j) ? j : [j];
}
/* Wert einer Größe zur Stunde h aus einer Open-Meteo-Antwort */
function pick(res, h, vars){
  const times = res && res.hourly && res.hourly.time;
  if(!Array.isArray(times)) return null;
  const k = times.indexOf(new Date(h * H).toISOString().slice(0, 13) + ":00");
  if(k < 0) return null;
  const row = vars.split(",").map(v => { const x = res.hourly[v] ? res.hourly[v][k] : null; return x === null || x === undefined ? null : Math.round(x * 10) / 10; });
  return row.some(x => x !== null) ? row : null;
}
let filled = 0, failed = "";
const backoff = book.error && book.failedAt && NOW - Date.parse(book.failedAt) < BACKOFF_MS;
if(process.env.NO_FETCH !== "1" && !backoff){
  const open = [...have.values()].filter(s => (!s.w || !s.s) && (s.n || 0) < MAX_TRIES && s.h * H <= NOW).sort((a, b) => b.h - a.h);
  const days = [...new Set(open.map(s => day(s.h)))].slice(0, DAYS_PER_RUN);
  for(const d of days){
    const list = open.filter(s => day(s.h) === d);
    const q = `latitude=${list.map(s => s.p[0]).join(",")}&longitude=${list.map(s => s.p[1]).join(",")}&timezone=UTC&start_date=${d}&end_date=${d}`;
    list.forEach(s => { s.n = (s.n || 0) + 1; });
    try{
      const wx = await getJson(`https://api.open-meteo.com/v1/forecast?${q}&hourly=${W_VARS}&wind_speed_unit=kn`)
        .catch(() => getJson(`https://archive-api.open-meteo.com/v1/archive?${q}&hourly=${W_VARS}&wind_speed_unit=kn`));
      list.forEach((s, k) => { const row = pick(wx[k], s.h, W_VARS); if(row){ s.w = row; filled++; } });
    }catch(e){ failed = e.message; }
    try{
      const sea = await getJson(`https://marine-api.open-meteo.com/v1/marine?${q}&hourly=${S_VARS}`);
      list.forEach((s, k) => { const row = pick(sea[k], s.h, S_VARS); s.s = row || (s.n >= 3 ? [null, null, null, null, null] : undefined); if(!s.s) delete s.s; });
    }catch(e){ failed = failed || e.message; }
    list.forEach(s => { if(s.w && s.s) delete s.n; });
  }
}
book.slots = [...have.values()].sort((a, b) => a.h - b.h);
book.checked = new Date(NOW).toISOString();
if(failed){ book.error = failed; book.failedAt = new Date(NOW).toISOString(); }
else if(!backoff){ book.error = null; delete book.failedAt; }
book.felder = {p: "Breite, Länge", v: "Fahrt kn, Kurs °", q: "Herkunft der Position: ais, ais~ (zwischen zwei Meldungen), hafen, plan (Fahrplan-Schätzung)",
  w: "Temperatur °C, gefühlt °C, Wettercode (WMO), Wind kn, Böen kn, Windrichtung °, Luftdruck hPa, Bewölkung %, Niederschlag mm",
  s: "Wellenhöhe m, Periode s, Wellenrichtung °, Dünung m, Wassertemperatur °C", h: "Stunde seit 1970 (UTC)"};
writeFileSync(`${OUT}/logbuch.json`, JSON.stringify(book) + "\n");
const missing = book.slots.filter(s => !s.w).length;
console.log(`Logbuch: ${book.slots.length} Stunden, ${added} neu, Wetter für ${filled} nachgetragen, ${missing} noch offen${failed ? ` (${failed})` : ""}. Spur: ${spur.length} Meldungen.`);
