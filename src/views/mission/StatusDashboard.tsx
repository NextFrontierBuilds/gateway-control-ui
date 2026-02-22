import {
  IconRobot,
  IconLayoutKanban,
  IconClock,
  IconHeartbeat,
  IconRefresh,
} from "@tabler/icons-react";
import { useRPC } from "../../lib/gateway-context";
import { useLocalQuery } from "../../lib/storage";

interface Agent {
  id: string;
  status?: string;
  [key: string]: unknown;
}

interface AgentsResponse {
  agents?: Agent[];
  [key: string]: unknown;
}

interface CronJob {
  id: string;
  enabled?: boolean;
  lastStatus?: string;
  [key: string]: unknown;
}

interface CronResponse {
  jobs?: CronJob[];
  [key: string]: unknown;
}

interface HealthData {
  status?: string;
  uptime?: number;
  [key: string]: unknown;
}

interface Task {
  id: string;
  status?: string;
}

interface ContentItem {
  id: string;
}

interface Lead {
  id: string;
}

function extractAgents(data: AgentsResponse | undefined): Agent[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.agents)) return data.agents;
  return [];
}

function extractCronJobs(data: CronResponse | undefined): CronJob[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.jobs)) return data.jobs;
  return [];
}

export default function StatusDashboard() {
  const health = useRPC<HealthData>("health");
  const agentsRPC = useRPC<AgentsResponse>("agents.list");
  const cronRPC = useRPC<CronResponse>("cron.list");
  const tasks = useLocalQuery<Task>("tasks");
  const content = useLocalQuery<ContentItem>("contentItems");
  const leads = useLocalQuery<Lead>("leads");

  const agents = extractAgents(agentsRPC.data);
  const cron = extractCronJobs(cronRPC.data);

  const activeAgents = agents.filter((a) => a.status === "active").length;
  const totalAgents = agents.length;
  const activeCron = cron.filter((j) => j.enabled !== false).length;
  const failedCron = cron.filter((j) => j.lastStatus === "failed").length;
  const inProgressTasks = tasks.data.filter((t) => t.status === "running" || t.status === "in-progress").length;
  const doneTasks = tasks.data.filter((t) => t.status === "done").length;

  const refresh = () => {
    health.refetch();
    agentsRPC.refetch();
    cronRPC.refetch();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Status Dashboard</h1>
        <button onClick={refresh} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
          <IconRefresh size={16} />
        </button>
      </div>

      {/* Primary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card
          icon={<IconRobot size={20} />}
          label="Agents"
          color="text-green-400"
          stats={[
            { label: "Active", value: activeAgents },
            { label: "Total", value: totalAgents },
          ]}
        />
        <Card
          icon={<IconLayoutKanban size={20} />}
          label="Tasks"
          color="text-blue-400"
          stats={[
            { label: "In Progress", value: inProgressTasks },
            { label: "Done", value: doneTasks },
            { label: "Total", value: tasks.data.length },
          ]}
        />
        <Card
          icon={<IconClock size={20} />}
          label="Cron Jobs"
          color="text-purple-400"
          stats={[
            { label: "Active", value: activeCron },
            { label: "Failed", value: failedCron },
            { label: "Total", value: cron.length },
          ]}
        />
        <Card
          icon={<IconHeartbeat size={20} />}
          label="System"
          color="text-cyan-400"
          stats={[
            { label: "Status", value: health.data?.status || "..." },
            { label: "Content", value: content.data.length },
            { label: "Leads", value: leads.data.length },
          ]}
        />
      </div>

      {/* Cron Jobs Table */}
      {cron.length > 0 && (
        <div className="rounded-lg border border-border bg-card">
          <div className="p-3 border-b border-border">
            <h2 className="text-sm font-medium">Cron Jobs</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border">
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Schedule</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cron.map((job) => (
                <tr key={job.id} className="hover:bg-accent/30">
                  <td className="px-4 py-2 font-medium">{String((job as Record<string, unknown>).name || job.id)}</td>
                  <td className="px-4 py-2 font-mono text-xs text-muted-foreground">
                    {(() => {
                      const s = (job as Record<string, unknown>).schedule;
                      if (!s) return "-";
                      if (typeof s === "string") return s;
                      if (typeof s === "object" && s !== null) {
                        const sched = s as { expr?: string; tz?: string };
                        return [sched.expr, sched.tz && `(${sched.tz})`].filter(Boolean).join(" ") || "-";
                      }
                      return "-";
                    })()}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      job.enabled !== false ? "bg-green-500/20 text-green-400" : "bg-neutral-500/20 text-neutral-400"
                    }`}>
                      {job.enabled !== false ? "Active" : "Paused"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Card({
  icon,
  label,
  color,
  stats,
}: {
  icon: React.ReactNode;
  label: string;
  color: string;
  stats: { label: string; value: number | string }[];
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className={color}>{icon}</span>
        <span className="text-sm font-medium">{label}</span>
      </div>
      <div className="space-y-1.5">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{s.label}</span>
            <span className="text-sm font-semibold">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
