import { useState, useCallback } from "react";
import {
  IconDeviceFloppy,
  IconPlugConnected,
  IconTrash,
  IconDatabaseImport,
  IconCheck,
  IconX,
  IconLoader2,
} from "@tabler/icons-react";
import { useConnected, useGatewayClient, useReconnect } from "../lib/gateway-context";
import { seedAll } from "../lib/seed-data";
import { BrowserGatewayClient, type GatewayConfig } from "../lib/gateway-client";

export default function Settings() {
  const connected = useConnected();
  const client = useGatewayClient();
  const reconnect = useReconnect();

  const [gatewayUrl, setGatewayUrl] = useState(
    () => localStorage.getItem("gateway-url") || ""
  );
  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem("gateway-token") || ""
  );
  const [sidecarUrl, setSidecarUrl] = useState(
    () => localStorage.getItem("sidecar-url") || ""
  );
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [testStatus, setTestStatus] = useState<"idle" | "testing" | "success" | "fail">("idle");
  const [seedStatus, setSeedStatus] = useState<string | null>(null);

  const handleSave = useCallback(() => {
    // Save to localStorage
    if (gatewayUrl.trim()) {
      localStorage.setItem("gateway-url", gatewayUrl.trim());
    } else {
      localStorage.removeItem("gateway-url");
    }

    if (authToken.trim()) {
      localStorage.setItem("gateway-token", authToken.trim());
    } else {
      localStorage.removeItem("gateway-token");
    }

    if (sidecarUrl.trim()) {
      localStorage.setItem("sidecar-url", sidecarUrl.trim());
    } else {
      localStorage.removeItem("sidecar-url");
    }

    setSaveStatus("Saved");
    setTimeout(() => setSaveStatus(null), 2000);

    // Reconnect with new settings
    reconnect();
  }, [gatewayUrl, authToken, sidecarUrl, reconnect]);

  const handleTestConnection = useCallback(async () => {
    setTestStatus("testing");
    const url = gatewayUrl.trim() || (() => {
      const loc = window.location;
      const isDev = loc.port === "5173" || loc.port === "5174" || loc.port === "5175";
      if (isDev) return "ws://127.0.0.1:18789";
      const wsProto = loc.protocol === "https:" ? "wss:" : "ws:";
      return `${wsProto}//${loc.host}`;
    })();

    const token = authToken.trim() || undefined;
    const config: GatewayConfig = {
      url,
      auth: token ? { token } : undefined,
    };

    const testClient = new BrowserGatewayClient(config);
    let resolved = false;

    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        testClient.disconnect();
        setTestStatus("fail");
      }
    }, 8000);

    const unsub = testClient.onConnectionChange((conn) => {
      if (conn && !resolved) {
        resolved = true;
        clearTimeout(timeout);
        unsub();
        testClient.disconnect();
        setTestStatus("success");
      }
    });

    testClient.connect();
  }, [gatewayUrl, authToken]);

  const handleSeed = async () => {
    setSeedStatus("Importing...");
    try {
      const result = await seedAll();
      setSeedStatus(`${result.leads} leads, ${result.tasks} tasks imported`);
      window.dispatchEvent(new Event("storage-seeded"));
    } catch (e) {
      setSeedStatus(`Error: ${e instanceof Error ? e.message : String(e)}`);
    }
    setTimeout(() => setSeedStatus(null), 4000);
  };

  const handleClearData = async () => {
    const dbs = await indexedDB.databases();
    for (const db of dbs) {
      if (db.name) indexedDB.deleteDatabase(db.name);
    }
    window.location.reload();
  };

  const serverInfo = client.serverInfo;

  return (
    <div className="p-6 space-y-8 max-w-2xl">
      <h1 className="text-lg font-semibold">Settings</h1>

      {/* Connection Section */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Connection
        </h2>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-muted-foreground mb-1">
              Gateway URL
            </label>
            <input
              type="text"
              value={gatewayUrl}
              onChange={(e) => setGatewayUrl(e.target.value)}
              placeholder="wss://machine-name.tail12345.ts.net"
              className="w-full bg-input rounded-md px-3 py-2 text-sm font-mono outline-none focus:ring-1 focus:ring-primary"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Leave empty for auto-detect (localhost in dev, same-origin in prod)
            </p>
          </div>

          <div>
            <label className="block text-sm text-muted-foreground mb-1">
              Auth Token
            </label>
            <input
              type="password"
              value={authToken}
              onChange={(e) => setAuthToken(e.target.value)}
              placeholder="Enter gateway auth token"
              className="w-full bg-input rounded-md px-3 py-2 text-sm font-mono outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-sm text-muted-foreground mb-1">
              Sidecar URL
            </label>
            <input
              type="text"
              value={sidecarUrl}
              onChange={(e) => setSidecarUrl(e.target.value)}
              placeholder="http://127.0.0.1:18790"
              className="w-full bg-input rounded-md px-3 py-2 text-sm font-mono outline-none focus:ring-1 focus:ring-primary"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Memory sidecar HTTP endpoint. Leave empty for default.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleTestConnection}
              disabled={testStatus === "testing"}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm bg-muted hover:bg-accent text-foreground cursor-pointer disabled:opacity-50"
            >
              {testStatus === "testing" ? (
                <IconLoader2 size={14} className="animate-spin" />
              ) : testStatus === "success" ? (
                <IconCheck size={14} className="text-green-400" />
              ) : testStatus === "fail" ? (
                <IconX size={14} className="text-red-400" />
              ) : (
                <IconPlugConnected size={14} />
              )}
              {testStatus === "testing" ? "Testing..." : "Test Connection"}
            </button>

            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm bg-primary text-primary-foreground cursor-pointer"
            >
              <IconDeviceFloppy size={14} />
              Save & Reconnect
            </button>

            {saveStatus && (
              <span className="text-xs text-green-400">{saveStatus}</span>
            )}
          </div>
        </div>
      </section>

      {/* Status Section */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Status
        </h2>
        <div className="bg-card border border-border rounded-lg p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Connection</span>
            <span className={connected ? "text-green-400" : "text-red-400"}>
              {connected ? "Connected" : "Disconnected"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Server Version</span>
            <span className="font-mono">{serverInfo?.version || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Available Methods</span>
            <span className="font-mono">{serverInfo?.methods.length ?? "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Available Events</span>
            <span className="font-mono">{serverInfo?.events.length ?? "—"}</span>
          </div>
        </div>
      </section>

      {/* Data Section */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Data
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSeed}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm bg-muted hover:bg-accent text-foreground cursor-pointer"
          >
            <IconDatabaseImport size={14} />
            Seed Data
          </button>
          <button
            onClick={handleClearData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm bg-muted hover:bg-accent text-red-400 cursor-pointer"
          >
            <IconTrash size={14} />
            Clear Local Data
          </button>
          {seedStatus && (
            <span className="text-xs text-green-400">{seedStatus}</span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Seed imports demo leads and tasks into IndexedDB. Clear removes all local data.
        </p>
      </section>
    </div>
  );
}
