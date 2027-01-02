/* Holt die aktuelle AIS-Position der Costa Deliziosa über aisstream.io.
   Läuft serverseitig (GitHub Action), weil aisstream keine Browser-Verbindungen erlaubt.
   Ergebnis: out/position.json (nur bei empfangener Meldung) und out/status.json (immer). */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import { randomBytes } from "node:crypto";
import { loadCalls, portsAround } from "./fahrplan.mjs";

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

const KEY = process.env.AISSTREAM_KEY;
const MMSI = process.env.SHIP_MMSI || "247282900";
const LISTEN_MS = Number(process.env.LISTEN_MS || 240000);   /* 4 Minuten lauschen */
const DIAG = process.env.DIAG === "1";                          /* Diagnose: alle Schiffe im Mittelmeer zählen */
const OUT = process.env.OUT_DIR || "out";

if(!KEY){ console.error("AISSTREAM_KEY fehlt (Repository-Secret)."); process.exit(1); }
mkdirSync(OUT, { recursive: true });

let previous = null;
try{
  const raw = existsSync(`${OUT}/position.json`) ? readFileSync(`${OUT}/position.json`, "utf8").trim() : "";
  previous = raw ? JSON.parse(raw) : null;
}catch(e){ previous = null; }

let fix = null, error = "", finished = false;
const started = Date.now();

async function toText(data){
  if(typeof data === "string") return data;
  if(data instanceof ArrayBuffer) return Buffer.from(data).toString("utf8");
  if(Buffer.isBuffer(data)) return data.toString("utf8");
  if(data && typeof data.text === "function") return data.text();
  return String(data);
}

function finish(){
  if(finished) return;
  finished = true;
  const status = {
    checked: new Date().toISOString(),
    received: !!fix,
    listenedSeconds: Math.round((Date.now() - started) / 1000),
    error: error || null,
    mmsi: MMSI
  };
  writeFileSync(`${OUT}/status.json`, JSON.stringify(status, null, 2) + "\n");
  if(fix){
    writeFileSync(`${OUT}/position.json`, JSON.stringify(fix, null, 2) + "\n");
    console.log("Position gespeichert:", fix);
  } else {
    console.log("Keine Meldung in", status.listenedSeconds, "s.", error ? "Fehler: " + error : "Schiff vermutlich außer Reichweite der Landstationen.");
    if(previous) console.log("Letzte bekannte Position bleibt:", previous.timestamp);
  }
  console.log(`${seen.size} verschiedene Schiffe im Suchfenster empfangen.`);
  if(DIAG){
    const costa = [...seen.entries()].filter(([, n]) => /COSTA/i.test(n));
    console.log("Davon Costa-Schiffe:", costa.length ? costa.map(([id, n]) => `${n} (${id})`).join(", ") : "keine");
  }
  try{ ws.close(); }catch(e){}
  setTimeout(() => process.exit(0), 200);
}

/* Suchfenster. Ein weltweites Fenster taugt nicht: aisstream liefert dann nur einen Ausschnitt des Datenstroms, und die
   eine Meldung des Schiffs geht darin unter (so geschehen vom 21. bis 30. Dez. 2026, als die letzte Meldung älter als
   sechs Tage war). Deshalb kleine Fenster dort, wo das Schiff sein kann:
   – um die letzte bekannte Position, solange sie jünger als drei Tage ist (wächst mit dem Alter),
   – entlang des Fahrplans: vom vorigen über den aktuellen bis zum nächsten Hafen. Das deckt auch eine Verspätung ab.
   Der MMSI-Filter von aisstream lieferte im Test nichts, deshalb wird die MMSI hier selbst verglichen. */
const MED = [[30, -6], [46, 37]];
const clampLat = x => Math.max(-85, Math.min(85, x));
function boxesAround(lat0, lat1, lon0, lon1){
  lat0 = clampLat(lat0); lat1 = clampLat(lat1);
  if(lon1 - lon0 >= 360) return [[[lat0, -180], [lat1, 180]]];
  const w = x => ((x + 540) % 360) - 180;
  const a = w(lon0), b = w(lon1);
  return a <= b ? [[[lat0, a], [lat1, b]]] : [[[lat0, a], [lat1, 180]], [[lat0, -180], [lat1, b]]];   /* über die Datumsgrenze */
}
function searchBoxes(){
  const boxes = [];
  const ageDays = previous && Number.isFinite(previous.lat) && Number.isFinite(previous.lon)
    ? (Date.now() - Date.parse(previous.timestamp || 0)) / 86400000 : NaN;
  if(ageDays >= 0 && ageDays <= 3){
    const r = 3 + 8 * ageDays;
    boxes.push(...boxesAround(previous.lat - r, previous.lat + r, previous.lon - r, previous.lon + r));
  }
  try{
    const ports = portsAround(loadCalls(), Date.now());
    const pairs = ports.length === 1 ? [[ports[0], ports[0]]] : ports.slice(1).map((q, i) => [ports[i], q]);
    for(const [p, q] of pairs){
      let d = q.lon - p.lon;                                   /* kürzerer Weg, auch über die Datumsgrenze */
      if(d > 180) d -= 360; else if(d < -180) d += 360;
      const lonA = Math.min(p.lon, p.lon + d), lonB = Math.max(p.lon, p.lon + d);
      boxes.push(...boxesAround(Math.min(p.lat, q.lat) - 4, Math.max(p.lat, q.lat) + 4, lonA - 4, lonB + 4));
    }
  }catch(e){ console.error("Fahrplan nicht lesbar:", e.message); }
  return boxes.length ? boxes : [MED];
}

/* Warum lehnt aisstream ab? Der WebSocket verrät den HTTP-Status nicht, deshalb derselbe Verbindungsaufbau von Hand. */
function probe(){
  return new Promise(resolve => {
    const done = x => { try{ req.destroy(); }catch(e){} resolve(x); };
    const req = httpsRequest({host: "stream.aisstream.io", path: "/v0/stream", timeout: 15000, headers: {
      Connection: "Upgrade", Upgrade: "websocket", "Sec-WebSocket-Version": "13", "Sec-WebSocket-Key": randomBytes(16).toString("base64")}});
    req.on("upgrade", () => done("Verbindungsaufbau klappt jetzt wieder"));
    req.on("response", res => done(`HTTP ${res.statusCode}${res.statusMessage ? " " + res.statusMessage : ""}`));
    req.on("timeout", () => done("keine Antwort"));
    req.on("error", e => done(e.code || e.message || "Netzwerkfehler"));
    req.end();
  });
}

const seen = new Map();                                          /* Diagnose: MMSI → Name */
const TRIES = Number(process.env.CONNECT_TRIES || 3);            /* Verbindungsversuche je Abfrage */
let ws = null, tries = 0;
function connect(){
  tries++;
  let opened = false, failed = "";
  const sock = ws = new WebSocket(process.env.AISSTREAM_URL || "wss://stream.aisstream.io/v0/stream");
  sock.addEventListener("open", () => {
    opened = true;
    const boxes = DIAG ? [MED] : searchBoxes();
    sock.send(JSON.stringify({ APIKey: KEY, BoundingBoxes: boxes, FilterMessageTypes: ["PositionReport", "LongRangeAisBroadcastMessage"] }));
    console.log(DIAG ? "Diagnose: alle Positionsmeldungen im Mittelmeer"
      : `Verbunden, warte auf MMSI ${MMSI}. Suchfenster: ` + boxes.map(b => `${b[0][0].toFixed(0)}..${b[1][0].toFixed(0)} N / ${b[0][1].toFixed(0)}..${b[1][1].toFixed(0)} O`).join("; "));
  });
  sock.addEventListener("message", onMessage);
  sock.addEventListener("error", ev => { failed = ev && ev.message ? ev.message : "WebSocket-Fehler"; console.error("WebSocket:", failed); });
  sock.addEventListener("close", async ev => {
    if(finished || sock !== ws) return;
    if(!opened){
      /* Schon der Verbindungsaufbau ist gescheitert: kurz warten und noch einmal, zuletzt den Grund feststellen */
      if(tries < TRIES && Date.now() - started < LISTEN_MS - 60000){ await new Promise(r => setTimeout(r, 20000)); if(!finished) connect(); return; }
      error = `aisstream.io nimmt keine Verbindung an (${await probe()})`;
      console.error(error);
      return finish();
    }
    if(!fix && !error && ev && ev.code !== 1000) error = failed || `Verbindung geschlossen (Code ${ev.code}${ev.reason ? ", " + ev.reason : ""})`;
    finish();
  });
}
async function onMessage(ev){
  let m;
  try{ m = JSON.parse(await toText(ev.data)); }catch(e){ return; }
  if(m && (m.error || m.Error)){ error = String(m.error || m.Error); console.error("aisstream:", error); return finish(); }
  /* Neben der normalen Positionsmeldung (Typ 1–3) auch die Langstrecken-Meldung (Typ 27), die Schiffe fern der Küste senden */
  const long = m && m.Message && m.Message.LongRangeAisBroadcastMessage;
  const pr = m && m.Message && (m.Message.PositionReport || long);
  const meta = (m && m.MetaData) || {};
  if(!pr) return;
  const id = String(meta.MMSI ?? pr.UserID ?? "");
  if(!seen.has(id)) seen.set(id, (meta.ShipName || "").trim());
  if(id !== String(MMSI)) return;
  console.log("Zielschiff gesehen:", meta.ShipName, pr.Latitude, pr.Longitude, pr.Sog, "kn");
  const lat = pr.Latitude ?? meta.latitude, lon = pr.Longitude ?? meta.longitude;
  if(!Number.isFinite(lat) || !Number.isFinite(lon)) return;
  const t = Date.parse(String(meta.time_utc || "").replace(" +0000 UTC", "Z").replace(" ", "T"));
  fix = {
    lat: +lat.toFixed(5), lon: +lon.toFixed(5),
    sog: Number.isFinite(pr.Sog) ? +pr.Sog.toFixed(1) : null,
    cog: Number.isFinite(pr.Cog) ? Math.round(pr.Cog) : null,
    heading: Number.isFinite(pr.TrueHeading) && pr.TrueHeading < 360 ? pr.TrueHeading : null,
    navStatus: pr.NavigationalStatus ?? null,
    shipName: (meta.ShipName || "").trim() || null,
    timestamp: new Date(Number.isFinite(t) ? t : Date.now()).toISOString(),
    source: long ? "aisstream.io, AIS-Langstreckenmeldung, über GitHub Action" : "aisstream.io, terrestrisches AIS, über GitHub Action"
  };
  finish();
}
connect();
setTimeout(finish, LISTEN_MS);
