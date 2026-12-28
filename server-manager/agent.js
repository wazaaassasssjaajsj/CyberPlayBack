"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const HOST = "127.0.0.1"; // Deliberately local-only; do not expose this agent directly.
const PORT = Number(process.env.KRYVON_PORT || 47821);
const TOKEN = process.env.KRYVON_AGENT_TOKEN;
const SERVER_DIR = process.env.MINECRAFT_SERVER_DIR;
const PAPER_JAR = process.env.PAPER_JAR || "paper-1.20.1.jar";
const WEB_ROOT = path.join(__dirname, "public");

if (!TOKEN || TOKEN.length < 32) {
  console.error("Set KRYVON_AGENT_TOKEN to a random secret of at least 32 characters.");
  process.exit(1);
}
if (!SERVER_DIR || !path.isAbsolute(SERVER_DIR)) {
  console.error("Set MINECRAFT_SERVER_DIR to the absolute path of your Paper server folder.");
  process.exit(1);
}
const jarPath = path.resolve(SERVER_DIR, PAPER_JAR);
if (!fs.existsSync(jarPath)) {
  console.error("Paper JAR not found:", jarPath);
  process.exit(1);
}

let serverProcess = null;
let state = "stopped";
let consoleLines = [];
let lastExit = null;

function addLog(line) {
  const clean = String(line).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").slice(0, 2000);
  consoleLines.push({ at: new Date().toISOString(), line: clean });
  if (consoleLines.length > 300) consoleLines = consoleLines.slice(-300);
}

function json(res, code, data) {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => { raw += chunk; if (raw.length > 4096) reject(new Error("Body too large")); });
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}
function startServer() {
  if (serverProcess && !serverProcess.killed) return { ok: false, message: "Server is already running." };
  addLog("Starting Paper 1.20.1...");
  state = "starting";
  serverProcess = spawn("java", ["-Xms1G", "-Xmx2G", "-jar", PAPER_JAR, "nogui"], {
    cwd: SERVER_DIR, windowsHide: true, stdio: ["pipe", "pipe", "pipe"]
  });
  serverProcess.stdout.on("data", d => String(d).split(/\r?\n/).filter(Boolean).forEach(addLog));
  serverProcess.stderr.on("data", d => String(d).split(/\r?\n/).filter(Boolean).forEach(line => addLog("[stderr] " + line)));
  serverProcess.on("spawn", () => { state = "running"; addLog("Paper process started."); });
  serverProcess.on("error", err => { state = "stopped"; addLog("Process error: " + err.message); });
  serverProcess.on("exit", (code, signal) => {
    state = "stopped"; lastExit = { code, signal, at: new Date().toISOString() };
    addLog("Server stopped (code " + code + ")."); serverProcess = null;
  });
  return { ok: true, message: "Start requested." };
}
function sendCommand(command) {
  if (!serverProcess || !serverProcess.stdin || serverProcess.killed) return false;
  if (typeof command !== "string" || command.length < 1 || command.length > 180 || /[\r\n\u0000]/.test(command)) return false;
  // Commands are sent only to the configured Minecraft process, never to a shell.
  serverProcess.stdin.write(command + "\n");
  addLog("> " + command);
  return true;
}
function stopServer() {
  if (!serverProcess) return { ok: false, message: "Server is not running." };
  sendCommand("stop");
  state = "stopping";
  return { ok: true, message: "Graceful stop requested." };
}
function serveStatic(req, res) {
  const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const target = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const file = path.resolve(WEB_ROOT, target);
  if (!file.startsWith(WEB_ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end("Not found");
  }
  const type = file.endsWith(".html") ? "text/html; charset=utf-8" : file.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/plain";
  res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
  fs.createReadStream(file).pipe(res);
}

const app = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "GET" && !url.pathname.startsWith("/api/")) return serveStatic(req, res);
  if (!url.pathname.startsWith("/api/")) return json(res, 404, { error: "Not found" });
  if (req.headers["x-kryvon-token"] !== TOKEN) return json(res, 401, { error: "Unauthorized" });

  if (req.method === "GET" && url.pathname === "/api/status") {
    return json(res, 200, { ok: true, state, pid: serverProcess?.pid || null, version: "Paper 1.20.1", lastExit });
  }
  if (req.method === "GET" && url.pathname === "/api/console") {
    return json(res, 200, { lines: consoleLines });
  }
  if (req.method === "POST" && url.pathname === "/api/start") return json(res, 200, startServer());
  if (req.method === "POST" && url.pathname === "/api/stop") return json(res, 200, stopServer());
  if (req.method === "POST" && url.pathname === "/api/command") {
    try {
      const body = await readBody(req);
      if (!sendCommand(body.command)) return json(res, 400, { error: "Invalid command or server is stopped." });
      return json(res, 200, { ok: true });
    } catch (e) { return json(res, 400, { error: e.message }); }
  }
  return json(res, 404, { error: "Not found" });
});

app.listen(PORT, HOST, () => {
  console.log("Kryvon Server Manager available at http://" + HOST + ":" + PORT);
  console.log("Local-only mode enabled. Do not port-forward this port.");
});
