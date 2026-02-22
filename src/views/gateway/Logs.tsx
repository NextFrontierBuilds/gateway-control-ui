import { useEffect, useRef, useState } from "react";
import { IconPlayerStop, IconPlayerPlay, IconTrash } from "@tabler/icons-react";
import { useGatewayEvent } from "../../lib/gateway-context";

function safeStringify(val: unknown): string {
  try { return JSON.stringify(val); }
  catch { return String(val); }
}

interface LogEntry {
  timestamp: number;
  level?: string;
  message: string;
  event?: string;
}

export default function Logs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [paused, setPaused] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useGatewayEvent("*", (raw) => {
    if (pausedRef.current) return;
    const ev = raw as { event?: string; payload?: unknown };
    // Capture all events as log entries
    setLogs((prev) => {
      const entry: LogEntry = {
        timestamp: Date.now(),
        level: "info",
        message: typeof ev.payload === "string" ? ev.payload : safeStringify(ev.payload),
        event: ev.event as string | undefined,
      };
      const next = [...prev, entry];
      // Keep last 500 entries
      return next.length > 500 ? next.slice(-500) : next;
    });
  });

  useEffect(() => {
    if (!paused) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, paused]);

  const levelColor = (level?: string) => {
    switch (level) {
      case "error": return "text-red-400";
      case "warn": return "text-yellow-400";
      case "debug": return "text-neutral-500";
      default: return "text-muted-foreground";
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border">
        <h1 className="text-lg font-semibold">Logs</h1>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{logs.length} entries</span>
          <button
            onClick={() => setPaused(!paused)}
            className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer"
            title={paused ? "Resume" : "Pause"}
          >
            {paused ? <IconPlayerPlay size={16} /> : <IconPlayerStop size={16} />}
          </button>
          <button
            onClick={() => setLogs([])}
            className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer"
            title="Clear"
          >
            <IconTrash size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto font-mono text-xs p-2 space-y-0.5">
        {logs.length === 0 && (
          <div className="text-muted-foreground text-center mt-20 text-sm font-sans">
            Waiting for events...
          </div>
        )}
        {logs.map((entry, i) => (
          <div key={i} className="flex gap-2 px-2 py-0.5 hover:bg-accent/30 rounded">
            <span className="text-neutral-600 shrink-0">
              {new Date(entry.timestamp).toLocaleTimeString()}
            </span>
            {entry.event && (
              <span className="text-primary shrink-0">[{String(entry.event)}]</span>
            )}
            <span className={levelColor(entry.level)}>{entry.message}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
