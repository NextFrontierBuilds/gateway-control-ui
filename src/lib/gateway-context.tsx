import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { BrowserGatewayClient, type GatewayConfig } from "./gateway-client";

interface GatewayContextValue {
  client: BrowserGatewayClient;
  connected: boolean;
  reconnect: () => void;
}

const GatewayContext = createContext<GatewayContextValue | null>(null);

function isLocalhost(url: string): boolean {
  return /127\.0\.0\.1|localhost/.test(url);
}

function isDeployedHost(): boolean {
  const h = window.location.hostname;
  return h !== "localhost" && h !== "127.0.0.1" && !["5173", "5174", "5175"].includes(window.location.port);
}

function getGatewayUrl(): string {
  // 1. Check localStorage for user-configured URL
  //    Skip stale localhost URLs when running on a deployed host
  const saved = localStorage.getItem("gateway-url");
  if (saved && !(isDeployedHost() && isLocalhost(saved))) return saved;

  // 2. Build-time env var (set via Vercel env)
  const envUrl = import.meta.env.VITE_GATEWAY_URL;
  if (envUrl) return envUrl;

  // 3. Dev mode: hardcoded localhost
  const loc = window.location;
  const isDev = loc.port === "5173" || loc.port === "5174" || loc.port === "5175";
  if (isDev) return "ws://127.0.0.1:18789";

  // 4. Same-origin (served by gateway directly)
  const wsProtocol = loc.protocol === "https:" ? "wss:" : "ws:";
  return `${wsProtocol}//${loc.host}`;
}

function createClient(): BrowserGatewayClient {
  const urlToken = new URLSearchParams(window.location.search).get("token");
  const savedToken = localStorage.getItem("gateway-token");
  const envToken = import.meta.env.VITE_GATEWAY_TOKEN;
  // URL param > env var (authoritative for deployment) > localStorage
  const token = urlToken || envToken || savedToken || undefined;
  if (urlToken) localStorage.setItem("gateway-token", urlToken);

  const config: GatewayConfig = {
    url: getGatewayUrl(),
    auth: token ? { token } : undefined,
  };
  return new BrowserGatewayClient(config);
}

export function GatewayProvider({ children }: { children: ReactNode }) {
  const clientRef = useRef<BrowserGatewayClient | null>(null);
  const [connected, setConnected] = useState(false);

  if (!clientRef.current) {
    clientRef.current = createClient();
  }

  const reconnect = useCallback(() => {
    if (clientRef.current) {
      clientRef.current.disconnect();
    }
    clientRef.current = createClient();
    const unsub = clientRef.current.onConnectionChange(setConnected);
    clientRef.current.connect();
    // Return cleanup (stored in ref below)
    return unsub;
  }, []);

  useEffect(() => {
    const client = clientRef.current!;
    const unsub = client.onConnectionChange(setConnected);
    client.connect();
    return () => {
      unsub();
      client.disconnect();
    };
  }, []);

  return (
    <GatewayContext.Provider value={{ client: clientRef.current!, connected, reconnect }}>
      {children}
    </GatewayContext.Provider>
  );
}

function useGateway() {
  const ctx = useContext(GatewayContext);
  if (!ctx) throw new Error("useGateway must be used within GatewayProvider");
  return ctx;
}

export function useConnected() {
  return useGateway().connected;
}

export function useGatewayClient() {
  return useGateway().client;
}

export function useReconnect() {
  return useGateway().reconnect;
}

// Hook: call an RPC method and return { data, error, loading, refetch }
export function useRPC<T = unknown>(method: string | null, params?: unknown) {
  const { client, connected } = useGateway();
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(false);
  const paramsKey = JSON.stringify(params);

  const fetch = useCallback(async () => {
    if (!method || !connected) return;
    setLoading(true);
    setError(null);
    try {
      const result = await client.request<T>(method, params);
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, connected, method, paramsKey]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, error, loading, refetch: fetch };
}

// Hook: fire-and-forget RPC mutation
export function useRPCMutation<T = unknown>(method: string) {
  const { client } = useGateway();
  const [loading, setLoading] = useState(false);

  const mutate = useCallback(async (params?: unknown): Promise<T> => {
    setLoading(true);
    try {
      return await client.request<T>(method, params);
    } finally {
      setLoading(false);
    }
  }, [client, method]);

  return { mutate, loading };
}

// Hook: subscribe to gateway events
export function useGatewayEvent(event: string, handler: (payload: unknown) => void) {
  const { client } = useGateway();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    return client.on(event, (payload) => handlerRef.current(payload));
  }, [client, event]);
}
