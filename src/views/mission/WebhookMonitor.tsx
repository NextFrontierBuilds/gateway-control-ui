import { useState } from "react";
import {
  IconCheck,
  IconX,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
import { useLocalQuery } from "../../lib/storage";

interface WebhookLog {
  id: string;
  event: string;
  source: string;
  status: "success" | "failure";
  timestamp: number;
  payload?: string;
  response?: string;
  error?: string;
}

export default function WebhookMonitor() {
  const { data: logs } = useLocalQuery<WebhookLog>("webhookLogs");
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = selectedSource ? logs.filter((l) => l.source === selectedSource) : logs;
  const sources = [...new Set(logs.map((l) => l.source))];
  const successCount = logs.filter((l) => l.status === "success").length;
  const failedCount = logs.filter((l) => l.status === "failure").length;

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-3 border-b border-border space-y-3">
        <h1 className="text-lg font-semibold">Webhook Monitor</h1>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          <MiniStat label="Total" value={logs.length} color="text-foreground" />
          <MiniStat label="Success" value={successCount} color="text-green-400" />
          <MiniStat label="Failed" value={failedCount} color="text-red-400" />
          <MiniStat label="Sources" value={sources.length} color="text-cyan-400" />
        </div>

        {/* Source filters */}
        <div className="flex gap-1 overflow-x-auto">
          <button
            onClick={() => setSelectedSource(null)}
            className={`px-2 py-1 rounded text-xs cursor-pointer ${!selectedSource ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50"}`}
          >
            All
          </button>
          {sources.map((src) => (
            <button
              key={src}
              onClick={() => setSelectedSource(src === selectedSource ? null : src)}
              className={`px-2 py-1 rounded text-xs cursor-pointer ${selectedSource === src ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50"}`}
            >
              {src}
            </button>
          ))}
        </div>
      </div>

      {/* Log entries */}
      <div className="flex-1 overflow-y-auto divide-y divide-border">
        {filtered.length === 0 && (
          <div className="p-8 text-center text-sm text-muted-foreground">No webhook logs</div>
        )}
        {filtered
          .sort((a, b) => b.timestamp - a.timestamp)
          .map((log) => (
            <div key={log.id} className="hover:bg-accent/20">
              <button
                onClick={() => setExpanded(expanded === log.id ? null : log.id)}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left cursor-pointer"
              >
                {log.status === "success" ? (
                  <IconCheck size={16} className="text-green-400 shrink-0" />
                ) : (
                  <IconX size={16} className="text-red-400 shrink-0" />
                )}
                <span className="text-sm font-medium flex-1 truncate">{log.event}</span>
                <span className="text-xs text-muted-foreground bg-accent px-1.5 py-0.5 rounded">{log.source}</span>
                <span className="text-xs text-muted-foreground">{new Date(log.timestamp).toLocaleTimeString()}</span>
                {expanded === log.id ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
              </button>
              {expanded === log.id && (
                <div className="px-4 pb-3 space-y-2">
                  {log.payload && (
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Payload</div>
                      <pre className="text-xs font-mono bg-accent/50 rounded p-2 max-h-32 overflow-auto">{log.payload}</pre>
                    </div>
                  )}
                  {log.response && (
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Response</div>
                      <pre className="text-xs font-mono bg-accent/50 rounded p-2 max-h-32 overflow-auto">{log.response}</pre>
                    </div>
                  )}
                  {log.error && (
                    <div>
                      <div className="text-xs text-red-400 mb-1">Error</div>
                      <pre className="text-xs font-mono bg-red-500/10 rounded p-2 text-red-400">{log.error}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`text-lg font-semibold ${color}`}>{value}</div>
    </div>
  );
}
