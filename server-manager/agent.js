"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");

const HOST = "127.0.0.1";
const PORT = Number(process.env.KRYVON_PORT || 47821);
const TOKEN = process.env.KRYVON_AGENT_TOKEN || "";
const SERVER_DIR = path.resolve(process.env.MINECRAFT_SERVER_DIR || "");
const PAPER_JAR = process.env.PAPER_JAR || "paper-1.20.1.jar";
const PUBLIC_DIR = path.join(__dirname, "public");
const BACKUP_DIR = path.join(path.dirname(SERVER_DIR), path.basename(SERVER_DIR) + "-backups");
const MAX_BODY = 8 * 1024 * 1024;
const MAX_TEXT_FILE = 1024 * 1024;
const EDITABLE_EXT = new Set([".yml", ".yaml", ".properties", ".txt", ".toml", ".cfg", ".conf"]);
let minecraft = null;
let running = false;
let logLines = [];
let lastExit = null;
let previousCpu = null;

if (TOKEN.length < 32) {
  console.error("ERROR: KRYVON_AGENT_TOKEN debe tener al menos 32 caracteres.");
  process.exit(1);
}
if (!path.isAbsolute(SERVER_DIR) || !fs.existsSync(SERVER_DIR) || !fs.statSync(SERVER_DIR).isDirectory()) {
  console.error("ERROR: MINECRAFT_SERVER_DIR debe ser una carpeta existente.");
  process.exit(1);
}
const jarPath = path.resolve(SERVER_DIR, PAPER_JAR);
if (!jarPath.startsWith(SERVER_DIR + path.sep) || !fs.existsSync(jarPath)) {
  console.error("ERROR: No se encuentra el JAR de Paper dentro de la carpeta indicada.");
  process.exit(1);
}

function addLog(line) {
  const stamp = new Date().toLocaleTimeString();
  logLines.push("[" + stamp + "] " + String(line).replace(/\u001b\[[0-9;]*m/g, ""));
  if (logLines.length > 500) logLines = logLines.slice(-500);
}
function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}
function authorized(req) {
  const supplied = req.headers["x-kryvon-token"];
  return typeof supplied === "string" && supplied.length === TOKEN.length &&
    crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(TOKEN));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY) {
        reject(new Error("El contenido supera el límite permitido."));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error("JSON inválido")); }
    });
    req.on("error", reject);
  });
}
function safePath(relative) {
  if (typeof relative !== "string" || relative.includes("\0")) throw new Error("Ruta no válida.");
  const target = path.resolve(SERVER_DIR, relative || ".");
  if (target !== SERVER_DIR && !target.startsWith(SERVER_DIR + path.sep)) throw new Error("Ruta fuera de la carpeta del servidor.");
  return target;
}
function safeExistingPath(relative) {
  const target = safePath(relative);
  const real = fs.realpathSync(target);
  if (real !== SERVER_DIR && !real.startsWith(SERVER_DIR + path.sep)) throw new Error("La ruta apunta fuera del servidor.");
  return real;
}
function cpuSnapshot() {
  const cpus = os.cpus();
  let idle = 0, total = 0;
  for (const cpu of cpus) {
    for (const value of Object.values(cpu.times)) total += value;
    idle += cpu.times.idle;
  }
  return { idle, total };
}
function metrics() {
  const cpuList = os.cpus();
  const current = cpuSnapshot();
  let cpuPercent = null;
  if (previousCpu) {
    const total = current.total - previousCpu.total;
    const idle = current.idle - previousCpu.idle;
    if (total > 0) cpuPercent = Math.max(0, Math.min(100, Math.round((1 - idle / total) * 100)));
  }
  previousCpu = current;
  let disk = null;
  try {
    const s = fs.statfsSync(SERVER_DIR);
    disk = { totalBytes: Number(s.blocks) * Number(s.bsize), freeBytes: Number(s.bavail) * Number(s.bsize) };
  } catch {}
  return {
    cpuPercent,
    cpuModel: cpuList[0]?.model || "CPU",
    cpuCores: cpuList.length,
    memoryTotal: os.totalmem(),
    memoryFree: os.freemem(),
    memoryUsed: os.totalmem() - os.freemem(),
    uptimeSeconds: os.uptime(),
    platform: os.platform(),
    disk,
    serverRunning: running
  };
}
function startServer() {
  if (minecraft && running) return { ok: true, message: "El servidor ya está iniciado." };
  addLog("Iniciando Paper...");
  minecraft = spawn("java", ["-Xms1G", "-Xmx2G", "-jar", PAPER_JAR, "nogui"], {
    cwd: SERVER_DIR, windowsHide: true, stdio: ["pipe", "pipe", "pipe"]
  });
  running = true;
  lastExit = null;
  minecraft.stdout.on("data", data => data.toString().split(/\r?\n/).filter(Boolean).forEach(addLog));
  minecraft.stderr.on("data", data => data.toString().split(/\r?\n/).filter(Boolean).forEach(line => addLog("ERROR: " + line)));
  minecraft.on("error", err => { addLog("No se pudo iniciar Java: " + err.message); running = false; });
  minecraft.on("close", code => { addLog("Proceso Paper finalizado (código " + code + ")."); running = false; lastExit = code; minecraft = null; });
  return { ok: true, message: "Solicitud de inicio enviada." };
}
function listFiles(relative) {
  const dir = safeExistingPath(relative || ".");
  if (!fs.statSync(dir).isDirectory()) throw new Error("La ruta no es una carpeta.");
  return fs.readdirSync(dir, { withFileTypes: true }).map(entry => {
    const full = path.join(dir, entry.name);
    let size = null;
    try { if (entry.isFile()) size = fs.statSync(full).size; } catch {}
    return { name: entry.name, type: entry.isDirectory() ? "directory" : "file", size };
  }).sort((a,b) => a.type === b.type ? a.name.localeCompare(b.name) : a.type === "directory" ? -1 : 1);
}
function readTextFile(relative) {
  const file = safeExistingPath(relative);
  if (!fs.statSync(file).isFile()) throw new Error("No es un archivo.");
  if (!EDITABLE_EXT.has(path.extname(file).toLowerCase())) throw new Error("Por seguridad, solo se pueden leer archivos de configuración y texto.");
  const stat = fs.statSync(file);
  if (stat.size > MAX_TEXT_FILE) throw new Error("El archivo supera 1 MB.");
  return fs.readFileSync(file, "utf8");
}
function writeTextFile(relative, content) {
  const target = safePath(relative);
  const ext = path.extname(target).toLowerCase();
  if (!EDITABLE_EXT.has(ext)) throw new Error("Tipo de archivo no permitido para edición.");
  if (typeof content !== "string" || Buffer.byteLength(content) > MAX_TEXT_FILE) throw new Error("Contenido no válido o superior a 1 MB.");
  const parent = safeExistingPath(path.dirname(relative));
  const finalPath = path.join(parent, path.basename(target));
  if (fs.existsSync(finalPath)) {
    const real = fs.realpathSync(finalPath);
    if (real !== SERVER_DIR && !real.startsWith(SERVER_DIR + path.sep)) throw new Error("Ruta no permitida.");
    if (!fs.statSync(real).isFile()) throw new Error("El destino no es un archivo.");
  }
  fs.writeFileSync(finalPath, content, "utf8");
}
function listPlugins() {
  const dir = path.join(SERVER_DIR, "plugins");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).map(entry => {
    const full = path.join(dir, entry.name);
    return { name: entry.name, type: entry.isDirectory() ? "folder" : path.extname(entry.name).toLowerCase() === ".jar" ? "plugin" : "file",
      size: entry.isFile() ? fs.statSync(full).size : null };
  }).filter(item => item.type === "plugin" || item.type === "folder");
}
function backupFiles() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  return fs.readdirSync(BACKUP_DIR).filter(name => /^kryvon-backup-[0-9T-]+Z\.zip$/.test(name))
    .map(name => ({ name, size: fs.statSync(path.join(BACKUP_DIR, name)).size, created: fs.statSync(path.join(BACKUP_DIR, name)).mtime.toISOString() }))
    .sort((a,b) => b.created.localeCompare(a.created));
}
function runTar(args) {
  return new Promise((resolve, reject) => {
    const child = spawn("tar.exe", args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let error = "";
    child.stderr.on("data", d => error += d.toString());
    child.on("error", err => reject(new Error("No se pudo ejecutar tar.exe. Verificá que Windows tenga tar disponible: " + err.message)));
    child.on("close", code => code === 0 ? resolve() : reject(new Error("Falló la operación ZIP: " + error.slice(-1200))));
  });
}
async function createBackup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const name = "kryvon-backup-" + stamp + "Z.zip";
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  await runTar(["-a", "-c", "-f", path.join(BACKUP_DIR, name), "-C", SERVER_DIR, "."]);
  return { name, backups: backupFiles() };
}
async function restoreBackup(name) {
  if (running) throw new Error("Detené el servidor antes de restaurar una copia.");
  if (typeof name !== "string" || !/^kryvon-backup-[0-9T-]+Z\.zip$/.test(name)) throw new Error("Nombre de copia no válido.");
  const file = path.join(BACKUP_DIR, name);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) throw new Error("No se encontró esa copia.");
  await createBackup();
  await runTar(["-x", "-f", file, "-C", SERVER_DIR]);
  return { ok: true, message: "Copia restaurada. Se creó otra copia de seguridad antes de restaurar." };
}

async function handle(req, res) {
  const url = new URL(req.url, "http://" + HOST + ":" + PORT);
  if (req.method === "GET" && url.pathname === "/") {
    const index = path.join(PUBLIC_DIR, "index.html");
    if (!fs.existsSync(index)) { res.writeHead(404); return res.end("Falta public/index.html"); }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return fs.createReadStream(index).pipe(res);
  }
  if (!url.pathname.startsWith("/api/")) { res.writeHead(404); return res.end("Not found"); }
  if (!authorized(req)) return send(res, 401, { error: "No autorizado" });

  if (req.method === "GET" && url.pathname === "/api/status") {
    return send(res, 200, { running, pid: minecraft?.pid || null, lastExit, serverDir: SERVER_DIR, jar: PAPER_JAR });
  }
  if (req.method === "GET" && url.pathname === "/api/metrics") return send(res, 200, metrics());
  if (req.method === "GET" && url.pathname === "/api/console") return send(res, 200, { lines: logLines });
  if (req.method === "GET" && url.pathname === "/api/files") {
    try { return send(res, 200, { path: url.searchParams.get("path") || ".", items: listFiles(url.searchParams.get("path") || ".") }); }
    catch (err) { return send(res, 400, { error: err.message }); }
  }
  if (req.method === "GET" && url.pathname === "/api/file") {
    try { const relative = url.searchParams.get("path") || ""; return send(res, 200, { path: relative, content: readTextFile(relative) }); }
    catch (err) { return send(res, 400, { error: err.message }); }
  }
  if (req.method === "PUT" && url.pathname === "/api/file") {
    let body; try { body = await readBody(req); } catch (err) { return send(res, 400, { error: err.message }); }
    try { writeTextFile(body.path, body.content); return send(res, 200, { ok: true, message: "Archivo guardado." }); }
    catch (err) { return send(res, 400, { error: err.message }); }
  }
  if (req.method === "GET" && url.pathname === "/api/plugins") return send(res, 200, { plugins: listPlugins() });
  if (req.method === "GET" && url.pathname === "/api/backups") {
    try { return send(res, 200, { backups: backupFiles(), directory: BACKUP_DIR }); }
    catch (err) { return send(res, 500, { error: err.message }); }
  }
  if (req.method === "POST" && url.pathname === "/api/backup") {
    try { return send(res, 200, await createBackup()); }
    catch (err) { return send(res, 500, { error: err.message }); }
  }
  if (req.method === "POST" && url.pathname === "/api/restore") {
    let body; try { body = await readBody(req); } catch (err) { return send(res, 400, { error: err.message }); }
    try { return send(res, 200, await restoreBackup(body.name)); }
    catch (err) { return send(res, 400, { error: err.message }); }
  }
  if (req.method === "GET" && url.pathname === "/api/github/releases") {
    try {
      const response = await fetch("https://api.github.com/repos/wazaaassasssjaajsj/Kryvon-Client/releases?per_page=5", { headers: { "Accept": "application/vnd.github+json", "User-Agent": "Kryvon-Panel" }, signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error("GitHub respondió con estado " + response.status);
      const releases = await response.json();
      return send(res, 200, { releases: releases.map(r => ({ name: r.name || r.tag_name, tag: r.tag_name, url: r.html_url, published: r.published_at, prerelease: r.prerelease })) });
    } catch (err) { return send(res, 502, { error: "No se pudieron consultar las versiones de GitHub: " + err.message }); }
  }
  if (req.method === "POST" && url.pathname === "/api/start") {
    try { return send(res, 200, startServer()); } catch (err) { addLog(err.message); return send(res, 500, { error: err.message }); }
  }
  if (req.method === "POST" && url.pathname === "/api/stop") {
    if (!minecraft || !running) return send(res, 200, { ok: true, message: "El servidor ya está detenido." });
    minecraft.stdin.write("stop\n");
    return send(res, 200, { ok: true, message: "Comando de apagado enviado." });
  }
  if (req.method === "POST" && url.pathname === "/api/command") {
    let body; try { body = await readBody(req); } catch (err) { return send(res, 400, { error: err.message }); }
    if (!minecraft || !running) return send(res, 409, { error: "El servidor no está iniciado." });
    if (typeof body.command !== "string" || !body.command.trim() || body.command.length > 500 || /[\r\n]/.test(body.command)) return send(res, 400, { error: "Comando vacío o no válido." });
    minecraft.stdin.write(body.command.trim() + "\n");
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: "Ruta no encontrada" });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(err => {
    addLog("Error interno: " + err.message);
    if (!res.headersSent) send(res, 500, { error: "Error interno" }); else res.end();
  });
});
server.listen(PORT, HOST, () => {
  console.log("Kryvon Panel disponible en http://" + HOST + ":" + PORT);
  console.log("Agente solo local. No publiques ni reenvíes este puerto.");
});
process.on("SIGINT", () => {
  if (minecraft && running) minecraft.stdin.write("stop\n");
  server.close(() => process.exit(0));
});
