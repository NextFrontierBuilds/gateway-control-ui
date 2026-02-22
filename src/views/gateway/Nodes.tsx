import { useState } from "react";
import { IconRefresh, IconInfoCircle } from "@tabler/icons-react";
import { useRPC, useRPCMutation } from "../../lib/gateway-context";

interface Node {
  id: string;
  name?: string;
  status?: string;
  type?: string;
  [key: string]: unknown;
}

interface NodesResponse {
  nodes?: Node[];
  [key: string]: unknown;
}

function extractNodes(data: NodesResponse | undefined): Node[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.nodes)) return data.nodes;
  return [];
}

export default function Nodes() {
  const { data, loading, refetch } = useRPC<NodesResponse>("node.list");
  const describeMutation = useRPCMutation<unknown>("node.describe");
  const [detail, setDetail] = useState<{ id: string; data: unknown } | null>(null);

  const handleDescribe = async (id: string) => {
    const result = await describeMutation.mutate({ id });
    setDetail({ id, data: result });
  };

  const nodes = extractNodes(data);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Nodes</h1>
        <button onClick={refetch} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
          <IconRefresh size={16} />
        </button>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading && <div className="p-4 text-sm text-muted-foreground">Loading...</div>}
        {!loading && nodes.length === 0 && (
          <div className="p-4 text-sm text-muted-foreground">No nodes connected</div>
        )}
        <div className="divide-y divide-border">
          {nodes.map((node) => (
            <div key={node.id} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/30">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{node.name || node.id}</div>
                <div className="text-xs text-muted-foreground">
                  {node.type && `Type: ${node.type}`}
                  {node.status && ` | Status: ${node.status}`}
                </div>
              </div>
              <button
                onClick={() => handleDescribe(node.id)}
                className="p-1.5 rounded hover:bg-accent text-muted-foreground cursor-pointer"
                title="Describe"
              >
                <IconInfoCircle size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {detail && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setDetail(null)} />
          <div className="detail-panel bg-card border-l border-border z-50">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-medium">Node: {detail.id}</h2>
              <button onClick={() => setDetail(null)} className="text-muted-foreground hover:text-foreground cursor-pointer text-sm">
                Close
              </button>
            </div>
            <div className="p-4">
              <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
                {(() => { try { return JSON.stringify(detail.data, null, 2); } catch { return String(detail.data); } })()}
              </pre>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
