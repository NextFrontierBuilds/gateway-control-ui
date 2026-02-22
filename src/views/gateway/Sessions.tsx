import { useState } from "react";
import { IconTrash, IconEye, IconRefresh } from "@tabler/icons-react";
import { useRPC, useRPCMutation } from "../../lib/gateway-context";

interface Session {
  key?: string;
  id: string;
  agentId?: string;
  status?: string;
  kind?: string;
  displayName?: string;
  messageCount?: number;
  [key: string]: unknown;
}

interface SessionsResponse {
  sessions?: Session[];
  [key: string]: unknown;
}

function extractSessions(raw: SessionsResponse | undefined): Session[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.sessions)) return raw.sessions.map((s: Session) => ({ ...s, id: s.key || s.id || String(Math.random()) }));
  return [];
}

export default function Sessions() {
  const { data: rawData, loading, refetch } = useRPC<SessionsResponse>("sessions.list");
  const data = extractSessions(rawData);
  const [preview, setPreview] = useState<{ id: string; content: unknown } | null>(null);
  const previewMutation = useRPCMutation<unknown>("sessions.preview");
  const deleteMutation = useRPCMutation("sessions.delete");

  const handlePreview = async (id: string) => {
    const content = await previewMutation.mutate({ id });
    setPreview({ id, content });
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutate({ id });
    if (preview?.id === id) setPreview(null);
    refetch();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Sessions</h1>
        <button onClick={refetch} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
          <IconRefresh size={16} />
        </button>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading && <div className="p-4 text-sm text-muted-foreground">Loading...</div>}
        {!loading && data.length === 0 && (
          <div className="p-4 text-sm text-muted-foreground">No sessions</div>
        )}
        <div className="divide-y divide-border">
          {data.map((s) => (
            <div key={s.id} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/30">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{s.id}</div>
                <div className="text-xs text-muted-foreground">
                  {s.agentId && `Agent: ${s.agentId}`}
                  {s.messageCount != null && ` | ${s.messageCount} messages`}
                  {s.status && ` | ${s.status}`}
                </div>
              </div>
              <button
                onClick={() => handlePreview(s.id)}
                className="p-1.5 rounded hover:bg-accent text-muted-foreground cursor-pointer"
                title="Preview"
              >
                <IconEye size={16} />
              </button>
              <button
                onClick={() => handleDelete(s.id)}
                className="p-1.5 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive cursor-pointer"
                title="Delete"
              >
                <IconTrash size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Preview panel */}
      {preview && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setPreview(null)} />
          <div className="detail-panel bg-card border-l border-border z-50">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-medium">Session Preview</h2>
              <button onClick={() => setPreview(null)} className="text-muted-foreground hover:text-foreground cursor-pointer text-sm">
                Close
              </button>
            </div>
            <div className="p-4">
              <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
                {(() => { try { return JSON.stringify(preview.content, null, 2); } catch { return String(preview.content); } })()}
              </pre>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
