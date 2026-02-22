// HTTP client for the memory sidecar server

const SIDECAR_URL = localStorage.getItem("sidecar-url") || "http://127.0.0.1:18790";

export interface MemoryFile {
  name: string;
  path: string;
  type: "main" | "daily";
  modified: string;
}

export async function listMemoryFiles(): Promise<MemoryFile[]> {
  const res = await fetch(`${SIDECAR_URL}/api/memory/list`);
  if (!res.ok) throw new Error(`Sidecar error: ${res.status}`);
  return res.json();
}

export async function readMemoryFile(path: string): Promise<string> {
  const res = await fetch(`${SIDECAR_URL}/api/memory/read?path=${encodeURIComponent(path)}`);
  if (!res.ok) throw new Error(`Sidecar error: ${res.status}`);
  return res.text();
}
