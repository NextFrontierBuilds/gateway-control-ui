import {
  IconHeartbeat,
  IconRobot,
  IconClock,
  IconCoin,
  IconRefresh,
  IconCircleFilled,
} from "@tabler/icons-react";
import { useRPC } from "../../lib/gateway-context";

interface HealthData {
  status?: string;
  uptime?: number;
  memory?: { heapUsed?: number; heapTotal?: number };
  [key: string]: unknown;
}

interface Agent {
  id: string;
  name?: string;
  displayName?: string;
  status?: string;
  [key: string]: unknown;
}

interface AgentsResponse {
  agents?: Agent[];
  [key: string]: unknown;
}

interface UsageData {
  totalCost?: number;
  dailyCost?: number;
  requests?: number;
  [key: string]: unknown;
}

function extractAgents(data: AgentsResponse | undefined): Agent[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.agents)) return data.agents;
  return [];
}

export default function Overview() {
  const health = useRPC<HealthData>("health");
  const agentsRPC = useRPC<AgentsResponse>("agents.list");
  const usage = useRPC<UsageData>("usage.status");

  const agentsList = extractAgents(agentsRPC.data);
  const activeAgents = agentsList.filter((a) => a.status === "active");
  const uptimeHours = health.data?.uptime ? Math.floor(health.data.uptime / 3600) : 0;
  const uptimeMins = health.data?.uptime ? Math.floor((health.data.uptime % 3600) / 60) : 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Overview</h1>
        <button
          onClick={() => { health.refetch(); agentsRPC.refetch(); usage.refetch(); }}
          className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer"
        >
          <IconRefresh size={16} />
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<IconHeartbeat size={20} />}
          label="Status"
          value={health.data?.status || "unknown"}
          color="text-green-400"
          loading={health.loading}
        />
        <StatCard
          icon={<IconRobot size={20} />}
          label="Active Agents"
          value={`${activeAgents.length} / ${agentsList.length}`}
          color="text-blue-400"
          loading={agentsRPC.loading}
        />
        <StatCard
          icon={<IconClock size={20} />}
          label="Uptime"
          value={`${uptimeHours}h ${uptimeMins}m`}
          color="text-purple-400"
          loading={health.loading}
        />
        <StatCard
          icon={<IconCoin size={20} />}
          label="Usage"
          value={usage.data?.totalCost != null ? `$${usage.data.totalCost.toFixed(2)}` : "-"}
          color="text-yellow-400"
          loading={usage.loading}
        />
      </div>

      {/* Agents List */}
      <div className="rounded-lg border border-border bg-card">
        <div className="p-3 border-b border-border">
          <h2 className="text-sm font-medium">Agents</h2>
        </div>
        <div className="divide-y divide-border">
          {agentsRPC.loading && (
            <div className="p-4 text-sm text-muted-foreground">Loading...</div>
          )}
          {agentsList.length === 0 && !agentsRPC.loading && (
            <div className="p-4 text-sm text-muted-foreground">No agents registered</div>
          )}
          {agentsList.map((agent) => (
            <div key={agent.id} className="flex items-center gap-3 px-4 py-2.5">
              <IconCircleFilled
                size={8}
                className={agent.status === "active" ? "text-green-400" : "text-neutral-500"}
              />
              <span className="text-sm font-medium">{agent.displayName || agent.name || agent.id}</span>
              <span className="text-xs text-muted-foreground ml-auto capitalize">{agent.status || "unknown"}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Health Details */}
      {health.data && (
        <div className="rounded-lg border border-border bg-card">
          <div className="p-3 border-b border-border">
            <h2 className="text-sm font-medium">Health Details</h2>
          </div>
          <div className="p-4">
            <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
              {JSON.stringify(health.data, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
  loading,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  loading: boolean;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2 mb-2">
        <span className={color}>{icon}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <div className="text-lg font-semibold">
        {loading ? <span className="text-muted-foreground">...</span> : value}
      </div>
    </div>
  );
}
