import { IconRobot, IconCircleFilled, IconRefresh } from "@tabler/icons-react";
import { useRPC } from "../../lib/gateway-context";

interface Agent {
  id: string;
  name?: string;
  displayName?: string;
  status?: string;
  currentTask?: string;
  [key: string]: unknown;
}

interface AgentsResponse {
  agents?: Agent[];
  [key: string]: unknown;
}

function extractAgents(data: AgentsResponse | undefined): Agent[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.agents)) return data.agents;
  return [];
}

export default function OfficeView() {
  const { data: rawAgents, loading, refetch } = useRPC<AgentsResponse>("agents.list");
  const agents = extractAgents(rawAgents);

  const statusColor = (s?: string) => {
    switch (s) {
      case "active": return "border-green-500";
      case "blocked": return "border-red-500";
      default: return "border-neutral-600";
    }
  };

  const statusDot = (s?: string) => {
    switch (s) {
      case "active": return "text-green-400";
      case "blocked": return "text-red-400";
      default: return "text-neutral-500";
    }
  };

  const active = agents.filter((a) => a.status === "active").length;
  const idle = agents.filter((a) => a.status !== "active" && a.status !== "blocked").length;
  const blocked = agents.filter((a) => a.status === "blocked").length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Office</h1>
        <button onClick={refetch} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
          <IconRefresh size={16} />
        </button>
      </div>

      {loading && <div className="text-sm text-muted-foreground">Loading agents...</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className={`rounded-lg border-2 ${statusColor(agent.status)} bg-card p-4 relative`}
          >
            <IconCircleFilled
              size={10}
              className={`absolute top-3 right-3 ${statusDot(agent.status)}`}
            />
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
                <IconRobot size={20} className={agent.status === "active" ? "text-green-400 animate-pulse" : "text-muted-foreground"} />
              </div>
              <div>
                <div className="text-sm font-semibold">{agent.displayName || agent.name || agent.id}</div>
                <div className="text-xs text-muted-foreground capitalize">{agent.status || "idle"}</div>
              </div>
            </div>
            <div className="text-xs text-muted-foreground bg-accent/50 rounded px-2 py-1.5">
              {agent.currentTask
                ? <span className="text-foreground">{agent.currentTask}</span>
                : "Ready for work"
              }
            </div>
          </div>
        ))}
      </div>

      {agents.length > 0 && (
        <div className="flex gap-6 text-xs text-muted-foreground">
          <span><span className="inline-block w-2 h-2 rounded-full bg-green-400 mr-1" />{active} Active</span>
          <span><span className="inline-block w-2 h-2 rounded-full bg-neutral-500 mr-1" />{idle} Idle</span>
          <span><span className="inline-block w-2 h-2 rounded-full bg-red-400 mr-1" />{blocked} Blocked</span>
        </div>
      )}

      {!loading && agents.length === 0 && (
        <div className="text-center text-muted-foreground text-sm mt-10">No agents registered</div>
      )}
    </div>
  );
}
