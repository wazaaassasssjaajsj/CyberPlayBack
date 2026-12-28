"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const HOST = "127.0.0.1";
const PORT = Number(process.env.KRYVON_PORT || 47821);
const TOKEN = process.env.KRYVON_AGENT_TOKEN || "";
const SERVER_DIR = process.env.MINECRAFT_SERVER_DIR || "";
const PAPER_JAR = process.env.PAPER_JAR || "paper-1.20.1.jar";
const PUBLIC_DIR = path.join(__dirname, "public");
const MAX_BODY = 8192;

if (TOKEN.length < 32) {
  console.error("ERROR: KRYVON_AGENT_TOKEN debe tener al menos 32 caracteres.");
  process.exit(1);
}
if (!path.isAbsolute(SERVER_DIR) || !fs.existsSync(SERVER_DIR) || !fs.statSync(SERVER_DIR).isDirectory()) {
  console.error("ERROR: MINECRAFT_SERVER_DIR debe ser una carpeta existente con ruta absoluta.");
  process.exit(1);
}
const jarPath = path.resolve(SERVER_DIR, PAPER_JAR);
if (!jarPath.startsWith(path.resolve(SERVER_DIR) + path.sep) || !fs.existsSync(jarPath)) {
  console.error("ERROR: No se encuentra el JAR de Paper dentro de la carpeta indicada.");
  process.exit(1);
}

let minecraft = null;
let running = false;
let logLines = [];
let lastExit = null;

function addLog(line) {
  const stamp = new Date().toLocaleTimeString();
  logLines.push("[" + stamp + "] " + String(line).replace(/\u001b\[[0-9;]*m/g, ""));
  if (logLines.length > 300) logLines = logLines.slice(-300);
}
function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}
function authorized(req) {
  const supplied = req.headers["x-kryvon-token"];
  return typeof supplied === "string" && supplied.length === TOKEN.length &&
    require("node:crypto").timingSafeEqual(Buffer.from(supplied), Buffer.from(TOKEN));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > MAX_BODY) {
        reject(new Error("Cuerpo demasiado grande"));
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
function startServer() {
  if (minecraft && running) return { ok: true, message: "El servidor ya está iniciado." };
  addLog("Iniciando Paper...");
  minecraft = spawn("java", ["-Xms1G", "-Xmx2G", "-jar", PAPER_JAR, "nogui"], {
    cwd: SERVER_DIR,
    windowsHide: true,
    stdio: ["pipe", "pipe", "pipe"]
  });
  running = true;
  lastExit = null;
  minecraft.stdout.on("data", data => data.toString().split(/\r?\n/).filter(Boolean).forEach(addLog));
  minecraft.stderr.on("data", data => data.toString().split(/\r?\n/).filter(Boolean).forEach(line => addLog("ERROR: " + line)));
  minecraft.on("error", err => { addLog("No se pudo iniciar Java: " + err.message); running = false; });
  minecraft.on("close", code => {
    addLog("Proceso Paper finalizado (código " + code + ").");
    running = false;
    lastExit = code;
    minecraft = null;
  });
  return { ok: true, message: "Solicitud de inicio enviada." };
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
  if (req.method === "GET" && url.pathname === "/api/console") {
    return send(res, 200, { lines: logLines });
  }
  if (req.method === "POST" && url.pathname === "/api/start") {
    try { return send(res, 200, startServer()); }
    catch (err) { addLog(err.message); return send(res, 500, { error: err.message }); }
  }
  if (req.method === "POST" && url.pathname === "/api/stop") {
    if (!minecraft || !running) return send(res, 200, { ok: true, message: "El servidor ya está detenido." });
    minecraft.stdin.write("stop\n");
    return send(res, 200, { ok: true, message: "Comando de apagado enviado." });
  }
  if (req.method === "POST" && url.pathname === "/api/command") {
    let body;
    try { body = await readBody(req); } catch (err) { return send(res, 400, { error: err.message }); }
    if (!minecraft || !running) return send(res, 409, { error: "El servidor no está iniciado." });
    if (typeof body.command !== "string" || !body.command.trim() || body.command.length > 500 || /[\r\n]/.test(body.command)) {
      return send(res, 400, { error: "Comando vacío o no válido." });
    }
    minecraft.stdin.write(body.command.trim() + "\n");
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: "Ruta no encontrada" });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(err => {
    addLog("Error interno: " + err.message);
    if (!res.headersSent) send(res, 500, { error: "Error interno" });
    else res.end();
  });
});
server.listen(PORT, HOST, () => {
  console.log("Kryvon Server Manager disponible en http://" + HOST + ":" + PORT);
  console.log("El agente escucha solo en esta PC. No publiques ni reenvíes este puerto.");
});
process.on("SIGINT", () => {
  if (minecraft && running) minecraft.stdin.write("stop\n");
  server.close(() => process.exit(0));
});
