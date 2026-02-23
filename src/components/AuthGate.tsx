import { useEffect, useState, type ReactNode } from "react";

function isLocalDev(): boolean {
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || ["5173", "5174", "5175"].includes(window.location.port);
}

export default function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"checking" | "locked" | "ok">(isLocalDev() ? "ok" : "checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("gw-session");
    if (!token) { setState("locked"); return; }
    fetch(`/api/auth?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => setState(d.valid ? "ok" : "locked"))
      .catch(() => setState("locked"));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) { setError("Wrong password"); return; }
      const { token, gateway } = await res.json();
      localStorage.setItem("gw-session", token);
      if (gateway?.url) localStorage.setItem("gateway-url", gateway.url);
      if (gateway?.token) localStorage.setItem("gateway-token", gateway.token);
      setState("ok");
    } catch {
      setError("Connection failed");
    }
  }

  if (state === "checking") {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#111", color: "#888", fontFamily: "monospace" }}>
        Verifying...
      </div>
    );
  }

  if (state === "locked") {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#111", fontFamily: "monospace" }}>
        <form onSubmit={handleSubmit} style={{ textAlign: "center" }}>
          <h1 style={{ color: "#fff", fontSize: 18, marginBottom: 16 }}>Gateway Control</h1>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            style={{ padding: "8px 12px", background: "#222", color: "#fff", border: "1px solid #444", borderRadius: 4, fontFamily: "monospace", fontSize: 14, width: 220 }}
          />
          <button
            type="submit"
            style={{ marginLeft: 8, padding: "8px 16px", background: "#333", color: "#fff", border: "1px solid #555", borderRadius: 4, cursor: "pointer", fontFamily: "monospace", fontSize: 14 }}
          >
            Enter
          </button>
          {error && <p style={{ color: "#ff4444", marginTop: 8, fontSize: 13 }}>{error}</p>}
        </form>
      </div>
    );
  }

  return <>{children}</>;
}
