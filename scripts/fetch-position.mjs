/* Holt die Schiffsposition für den Positions-Job: die GPS-Position, die das mitreisende Handy in der App teilt
   (gemeinsamer Speicher, Bereich pos/ship). aisstream.io, bis Ende 2026 die AIS-Quelle, wurde am 31. Dez. 2026
   eingestellt; eine andere kostenlose AIS-Quelle gibt es nicht.
   Angenommen wird nur, was zum Fahrplan passt: auf See höchstens 400 sm von der erwarteten Position, im Hafen
   höchstens 6 sm vom Liegeplatz (weiter weg ist das Handy auf Landgang).
   Ergebnis: out/position.json (nur bei einer neueren, passenden Meldung) und out/status.json (immer).
   Zum Testen: NOW=2027-01-02T08:00:00Z, GPS_JSON='{"lat":…,"lon":…,"t":…}' statt des Abrufs. */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCalls } from "./fahrplan.mjs";

/* Hilfsaufruf für den Job: „node fetch-position.mjs --changed <ordner>“ sagt „yes“, wenn sich der Ordner gegenüber dem
   letzten Commit wesentlich geändert hat – neue Meldung mit merklich anderer Position (ab 0,1 sm) oder anderer Fahrt,
   erstmals bzw. nicht mehr empfangen, Fehlerzustand gewechselt, eine Wegmarke gemeldet oder ein neuer Tagebuch-Eintrag.
   Sonst „no“. */
if(process.argv[2] === "--changed"){
  const { execFileSync } = await import("node:child_process");
  const dir = process.argv[3] || "pub";
  const now = f => { try{ return JSON.parse(readFileSync(`${dir}/${f}`, "utf8")); }catch(e){ return null; } };
  const old = f => { try{ return JSON.parse(execFileSync("git", ["-C", dir, "show", `HEAD:${f}`], {encoding: "utf8", stdio: ["ignore", "pipe", "ignore"]})); }catch(e){ return null; } };
  const p1 = now("position.json"), p0 = old("position.json"), s1 = now("status.json"), s0 = old("status.json");
  const sent = j => JSON.stringify((j && j.sent) || {});
  let changed = !s0 || !!s1 !== !!s0 || !!(s1 && s1.received) !== !!s0.received || (s1 && s1.error || null) !== (s0.error || null)
    || sent(now("unterwegs-state.json")) !== sent(old("unterwegs-state.json"))
    || JSON.stringify((now("tagebuch.json") || {}).entries || []) !== JSON.stringify((old("tagebuch.json") || {}).entries || [])
    || JSON.stringify((now("logbuch.json") || {}).slots || []) !== JSON.stringify((old("logbuch.json") || {}).slots || []);
  if(!changed && p1 && (!p0 || p1.timestamp !== p0.timestamp)){
    const nm = p0 ? Math.hypot((p1.lat - p0.lat) * 60, (p1.lon - p0.lon) * 60 * Math.cos(p1.lat * Math.PI / 180)) : 99;
    changed = nm >= 0.1 || Math.abs((p1.sog || 0) - (p0.sog || 0)) >= 1;
  }
  console.log(changed ? "yes" : "no");
  process.exit(0);
}

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const U = require(join(ROOT, "unterwegs.js"));
const OUT = process.env.OUT_DIR || "out";
const NOW = process.env.NOW ? Date.parse(process.env.NOW) : Date.now();
const SITE = "https://schnitzhoferpeter.github.io/weltreise/";
const SEA_NM = 400, PORT_NM = 6;
const readJson = (file, fallback) => { try{ return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback; }catch(e){ return fallback; } };
mkdirSync(OUT, {recursive: true});

const previous = readJson(`${OUT}/position.json`, null);
const prevT = previous ? Date.parse(previous.timestamp || "") : NaN;

/* Anmeldung bei Firebase, für eine knappe Stunde in out/ gemerkt (dieselbe Datei wie in notify-highlights.mjs) */
async function firebaseAuth(apiKey){
  const file = `${OUT}/.firebase-token.json`;
  let tok = readJson(file, null);
  if(!tok || !tok.idToken || Date.now() > tok.exp){
    const login = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
      {method: "POST", headers: {"Content-Type": "application/json", Referer: SITE}, body: JSON.stringify({returnSecureToken: true}), signal: AbortSignal.timeout(15000)}).then(r => r.json());
    if(!login.idToken) throw new Error("Anmeldung bei Firebase abgelehnt: " + JSON.stringify(login.error || login).slice(0, 200));
    tok = {idToken: login.idToken, exp: Date.now() + 50 * 60000};
    try{ writeFileSync(file, JSON.stringify(tok)); }catch(e){}
  }
  return "?auth=" + encodeURIComponent(tok.idToken);
}
async function readGps(){
  if(process.env.GPS_JSON) return JSON.parse(process.env.GPS_JSON);
  const sync = readJson(join(ROOT, "data/sync.json"), {});
  const base = (sync.url || "").replace(/\/+$/, "");
  if(!base || !sync.apiKey) throw new Error("Gemeinsamer Speicher nicht eingerichtet (data/sync.json)");
  const r = await fetch(`${base}/pos/ship.json${await firebaseAuth(sync.apiKey)}`, {signal: AbortSignal.timeout(15000)});
  if(!r.ok) throw new Error(`Gemeinsamer Speicher antwortet mit HTTP ${r.status}`);
  return r.json();
}

/* Passt die Meldung zum Fahrplan? Liefert null, wenn ja, sonst den Grund. */
function mismatch(g){
  const calls = loadCalls();
  const port = calls.find(c => c.arrUtc && c.depUtc && g.t >= c.arrUtc && g.t < c.depUtc);
  if(port){
    const d = U.distNm(port.lat, port.lon, g.lat, g.lon);
    return d <= PORT_NM ? null : `${Math.round(d)} sm vom Liegeplatz in ${port.n} – Handy wohl auf Landgang`;
  }
  const leg = calls.findIndex((c, i) => i < calls.length - 1 && c.depUtc && calls[i + 1].arrUtc && g.t >= c.depUtc && g.t < calls[i + 1].arrUtc);
  if(leg < 0) return "außerhalb der Reise";
  const plan = U.build(calls, readJson(join(ROOT, "data/unterwegs.json"), {legs: []}));
  const est = U.along(plan, leg, (g.t - calls[leg].depUtc) / (calls[leg + 1].arrUtc - calls[leg].depUtc));
  if(!est) return null;
  const d = U.distNm(est.lat, est.lon, g.lat, g.lon);
  return d <= SEA_NM ? null : `${Math.round(d)} sm von der erwarteten Position`;
}

let fix = null, error = null, note = "";
try{
  const g = await readGps();
  if(!g || !Number.isFinite(g.lat) || !Number.isFinite(g.lon) || !Number.isFinite(g.t)) note = "Noch keine GPS-Meldung im gemeinsamen Speicher.";
  else if(g.t > NOW + 10 * 60000) note = "GPS-Meldung mit Zeit in der Zukunft verworfen.";
  else if(Number.isFinite(prevT) && g.t <= prevT) note = `Keine neuere GPS-Meldung; letzte vom ${new Date(prevT).toISOString()}.`;
  else {
    const why = mismatch(g);
    if(why) note = `GPS-Meldung verworfen: ${why}.`;
    else fix = {
      lat: +g.lat.toFixed(5), lon: +g.lon.toFixed(5),
      sog: Number.isFinite(g.sog) ? +g.sog.toFixed(1) : null,
      cog: Number.isFinite(g.cog) ? Math.round(g.cog) : null,
      accuracy: Number.isFinite(g.acc) ? Math.round(g.acc) : null,
      shipName: "COSTA DELIZIOSA",
      timestamp: new Date(g.t).toISOString(),
      source: "GPS vom Handy an Bord, über GitHub Action"
    };
  }
}catch(e){ error = e.message || String(e); }

writeFileSync(`${OUT}/status.json`, JSON.stringify({checked: new Date().toISOString(), received: !!fix, source: "gps", error}, null, 2) + "\n");
if(fix){
  writeFileSync(`${OUT}/position.json`, JSON.stringify(fix, null, 2) + "\n");
  console.log("GPS-Position gespeichert:", fix);
} else console.log(error ? "Fehler: " + error : note);
