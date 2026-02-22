import { IconCheck, IconX, IconRefresh } from "@tabler/icons-react";
import { useRPC, useRPCMutation, useGatewayEvent } from "../../lib/gateway-context";

interface ApprovalRequest {
  id: string;
  type?: string;
  command?: string;
  description?: string;
  requestedAt?: number;
  agentId?: string;
  [key: string]: unknown;
}

interface ApprovalsResponse {
  file?: Record<string, unknown>;
  pending?: ApprovalRequest[];
  requests?: ApprovalRequest[];
  [key: string]: unknown;
}

function extractApprovals(data: ApprovalsResponse | undefined): ApprovalRequest[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.pending)) return data.pending;
  if (Array.isArray(data.requests)) return data.requests;
  // If file-based format, extract pending approvals from the config
  if (data.file && typeof data.file === "object") {
    const agents = data.file.agents;
    if (agents && typeof agents === "object" && !Array.isArray(agents)) {
      return Object.entries(agents).map(([agentId, val]) => ({
        id: agentId,
        agentId,
        type: "agent-config",
        description: JSON.stringify(val),
      }));
    }
  }
  return [];
}

export default function Approvals() {
  const { data, loading, refetch } = useRPC<ApprovalsResponse>("exec.approvals.get");
  const resolveMutation = useRPCMutation("exec.approval.resolve");

  // Listen for new approval requests
  useGatewayEvent("exec.approval.requested", () => refetch());
  useGatewayEvent("exec.approval.resolved", () => refetch());

  const handleResolve = async (id: string, approved: boolean) => {
    await resolveMutation.mutate({ id, approved });
    refetch();
  };

  const requests = extractApprovals(data);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Exec Approvals</h1>
        <button onClick={refetch} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
          <IconRefresh size={16} />
        </button>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading && <div className="p-4 text-sm text-muted-foreground">Loading...</div>}
        {!loading && requests.length === 0 && (
          <div className="p-4 text-sm text-muted-foreground">No pending approval requests</div>
        )}
        <div className="divide-y divide-border">
          {requests.map((req) => (
            <div key={req.id} className="px-4 py-3 hover:bg-accent/30 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">{req.command || req.type || "Unknown"}</div>
                  {req.description && (
                    <div className="text-xs text-muted-foreground mt-0.5">{req.description}</div>
                  )}
                  {req.agentId && (
                    <div className="text-xs text-muted-foreground">Agent: {req.agentId}</div>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleResolve(req.id, true)}
                    className="p-1.5 rounded hover:bg-green-500/20 text-green-400 cursor-pointer"
                    title="Approve"
                  >
                    <IconCheck size={18} />
                  </button>
                  <button
                    onClick={() => handleResolve(req.id, false)}
                    className="p-1.5 rounded hover:bg-red-500/20 text-red-400 cursor-pointer"
                    title="Deny"
                  >
                    <IconX size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Raw config fallback */}
      {data && requests.length === 0 && !loading && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-sm font-medium mb-2">Approval Config</h2>
          <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
