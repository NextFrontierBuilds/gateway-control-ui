// WebSocket RPC client for clawdbot gateway

export interface GatewayConfig {
  url: string;
  auth?: { token?: string; password?: string };
}

interface PendingRequest {
  resolve: (payload: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

type EventHandler = (payload: unknown) => void;

export class BrowserGatewayClient {
  private ws: WebSocket | null = null;
  private requestId = 0;
  private pending = new Map<string, PendingRequest>();
  private eventHandlers = new Map<string, Set<EventHandler>>();
  private config: GatewayConfig;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private _connected = false;
  private _serverInfo: { version: string; methods: string[]; events: string[] } | null = null;
  private connectionListeners = new Set<(connected: boolean) => void>();
  private connectRequestId: string | null = null;

  constructor(config: GatewayConfig) {
    this.config = config;
  }

  get connected() { return this._connected; }
  get serverInfo() { return this._serverInfo; }

  connect() {
    if (this.ws) return;
    try {
      this.ws = new WebSocket(this.config.url);
      this.ws.onopen = () => this.handleOpen();
      this.ws.onmessage = (e) => this.handleMessage(e);
      this.ws.onclose = () => this.handleClose();
      this.ws.onerror = () => this.ws?.close();
    } catch {
      this.scheduleReconnect();
    }
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.setConnected(false);
  }

  async request<T = unknown>(method: string, params?: unknown, timeoutMs = 30000): Promise<T> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error("Not connected to gateway");
    }
    const id = String(++this.requestId);
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Request ${method} timed out`));
      }, timeoutMs);
      this.pending.set(id, { resolve: resolve as (p: unknown) => void, reject, timer });
      this.ws!.send(JSON.stringify({ type: "req", id, method, params }));
    });
  }

  on(event: string, handler: EventHandler): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event)!.add(handler);
    return () => { this.eventHandlers.get(event)?.delete(handler); };
  }

  onConnectionChange(handler: (connected: boolean) => void): () => void {
    this.connectionListeners.add(handler);
    return () => { this.connectionListeners.delete(handler); };
  }

  private handleOpen() {
    if (import.meta.env.DEV) console.log("[gw] WebSocket opened, waiting for challenge...");
  }

  private handleMessage(e: MessageEvent) {
    let frame: Record<string, unknown>;
    try {
      frame = JSON.parse(e.data as string);
    } catch {
      if (import.meta.env.DEV) console.warn("[gw] Failed to parse frame:", e.data);
      return;
    }

    const type = frame.type as string;
    if (import.meta.env.DEV) console.log("[gw] frame:", type, (frame.event as string) || (frame.id as string) || "", frame.ok);

    if (type === "event") {
      const event = frame.event as string;
      const payload = frame.payload;

      if (event === "connect.challenge") {
        // Respond with connect handshake — protocol v3, operator role
        if (import.meta.env.DEV) console.log("[gw] Got challenge, sending connect with auth:", !!this.config.auth?.token);
        this.connectRequestId = String(++this.requestId);
        this.ws!.send(JSON.stringify({
          type: "req",
          id: this.connectRequestId,
          method: "connect",
          params: {
            minProtocol: 3,
            maxProtocol: 3,
            client: {
              id: "clawdbot-control-ui",
              displayName: "Gateway Control UI",
              version: "1.0.0",
              platform: "web",
              mode: "webchat",
            },
            role: "operator",
            scopes: ["operator.admin", "operator.approvals", "operator.pairing"],
            caps: [],
            auth: this.config.auth || {},
            userAgent: navigator.userAgent,
            locale: navigator.language,
          },
        }));
        return;
      }

      // Dispatch event to handlers
      this.eventHandlers.get(event)?.forEach((h) => h(payload));
      this.eventHandlers.get("*")?.forEach((h) => h({ event, payload }));
      return;
    }

    // The connect response comes back as a "res" frame for our connect request,
    // followed by (or instead as) a "hello-ok" frame
    if (type === "res") {
      const id = frame.id as string;

      // If this is the response to our connect handshake, it may contain hello-ok data
      if (id === this.connectRequestId) {
        this.connectRequestId = null;
        // Connect succeeded — but we wait for hello-ok for full features info
        // Some gateways send hello-ok as the res payload itself
        if (frame.ok && frame.payload) {
          this.handleHelloOk(frame.payload as Record<string, unknown>);
        }
        return;
      }

      const pending = this.pending.get(id);
      if (!pending) return;
      this.pending.delete(id);
      clearTimeout(pending.timer);

      if (frame.ok) {
        pending.resolve(frame.payload);
      } else {
        const err = frame.error as { message?: string; code?: string } | undefined;
        pending.reject(new Error(err?.message || "RPC error"));
      }
      return;
    }

    if (type === "hello-ok") {
      this.handleHelloOk(frame);
      return;
    }
  }

  private handleHelloOk(frame: Record<string, unknown>) {
    const features = frame.features as { methods?: string[]; events?: string[] } | undefined;
    const server = frame.server as { version?: string } | undefined;
    this._serverInfo = {
      version: server?.version || "unknown",
      methods: features?.methods || [],
      events: features?.events || [],
    };
    if (import.meta.env.DEV) console.log("[gw] hello-ok! methods:", this._serverInfo.methods.length, "events:", this._serverInfo.events.length);
    this.setConnected(true);
  }

  private handleClose() {
    this.ws = null;
    this.connectRequestId = null;
    this.setConnected(false);
    // Reject all pending requests
    for (const [id, p] of this.pending) {
      clearTimeout(p.timer);
      p.reject(new Error("Connection closed"));
      this.pending.delete(id);
    }
    this.scheduleReconnect();
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2000);
  }

  private setConnected(val: boolean) {
    if (this._connected === val) return;
    this._connected = val;
    this.connectionListeners.forEach((h) => h(val));
  }
}
