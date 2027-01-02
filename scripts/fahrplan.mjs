/* Fahrplan aus index.html: alle Anläufe mit Ankunft und Abfahrt in UTC (arrUtc, depUtc). */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function loadCalls(){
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
    const naive = start + (day - 1) * 86400000 + (+hhmm.slice(0, 2)) * 3600000 + (+hhmm.slice(3)) * 60000;
    const ms = naive - offset(naive, tz) * 60000;
    return naive - offset(ms, tz) * 60000;
  };
  calls.forEach(c => { c.arrUtc = zoned(c.d1, c.arr, c.tz); c.depUtc = zoned(c.d2, c.dep, c.tz); });
  return calls;
}
