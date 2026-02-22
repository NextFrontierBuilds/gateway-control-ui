// Memory file browser sidecar server
// Serves ~/clawd/memory/ files via HTTP for the Memory Browser view
// Usage: node sidecar/server.mjs

import { createServer } from "node:http";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve, extname } from "node:path";
import { homedir } from "node:os";

const PORT = 18790;
const MEMORY_DIR = join(homedir(), "clawd", "memory");

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function json(res, data, status = 200) {
  cors(res);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function text(res, data, status = 200) {
  cors(res);
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(data);
}

async function listFiles() {
  const files = [];
  try {
    const entries = await readdir(MEMORY_DIR);
    for (const name of entries) {
      if (name.startsWith(".")) continue;
      const filePath = join(MEMORY_DIR, name);
      const s = await stat(filePath);
      if (!s.isFile()) continue;

      const isDaily = /^\d{4}-\d{2}-\d{2}/.test(name);
      files.push({
        name,
        path: name,
        type: isDaily ? "daily" : "main",
        modified: s.mtime.toISOString(),
      });
    }
  } catch (e) {
    // Directory may not exist yet
    console.warn(`Could not read ${MEMORY_DIR}:`, e.message);
  }
  return files.sort((a, b) => b.modified.localeCompare(a.modified));
}

async function readMemoryFile(path) {
  // Prevent directory traversal
  const resolved = resolve(MEMORY_DIR, path);
  if (!resolved.startsWith(MEMORY_DIR)) {
    throw new Error("Path traversal detected");
  }
  return readFile(resolved, "utf-8");
}

const server = createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    cors(res);
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  try {
    if (url.pathname === "/api/memory/list") {
      const files = await listFiles();
      json(res, files);
    } else if (url.pathname === "/api/memory/read") {
      const path = url.searchParams.get("path");
      if (!path) {
        json(res, { error: "Missing path parameter" }, 400);
        return;
      }
      const content = await readMemoryFile(path);
      text(res, content);
    } else if (url.pathname === "/health") {
      json(res, { status: "ok" });
    } else {
      json(res, { error: "Not found" }, 404);
    }
  } catch (e) {
    json(res, { error: e.message }, 500);
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Memory sidecar running at http://127.0.0.1:${PORT}`);
  console.log(`Serving files from: ${MEMORY_DIR}`);
});
