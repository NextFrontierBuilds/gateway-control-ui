import { useState } from "react";
import {
  IconPlus,
  IconPlayerPlay,
  IconTrash,
  IconEdit,
  IconRefresh,
  IconCircleFilled,
} from "@tabler/icons-react";
import { useRPC, useRPCMutation } from "../../lib/gateway-context";

interface CronSchedule {
  kind?: string;
  expr?: string;
  tz?: string;
}

interface CronJob {
  id: string;
  name?: string;
  schedule?: string | CronSchedule;
  command?: string;
  enabled?: boolean;
  lastRun?: number;
  lastStatus?: string;
  [key: string]: unknown;
}

function formatSchedule(schedule?: string | CronSchedule): string {
  if (!schedule) return "no schedule";
  if (typeof schedule === "string") return schedule;
  const parts: string[] = [];
  if (schedule.expr) parts.push(schedule.expr);
  if (schedule.tz) parts.push(`(${schedule.tz})`);
  return parts.join(" ") || "no schedule";
}

interface CronResponse {
  jobs?: CronJob[];
  [key: string]: unknown;
}

function extractJobs(data: CronResponse | undefined): CronJob[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.jobs)) return data.jobs;
  return [];
}

export default function Cron() {
  const { data: rawData, loading, refetch } = useRPC<CronResponse>("cron.list");
  const data = extractJobs(rawData);
  const runMutation = useRPCMutation("cron.run");
  const removeMutation = useRPCMutation("cron.remove");
  const addMutation = useRPCMutation("cron.add");
  const updateMutation = useRPCMutation("cron.update");

  const [showAdd, setShowAdd] = useState(false);
  const [editJob, setEditJob] = useState<CronJob | null>(null);
  const [form, setForm] = useState({ name: "", schedule: "", command: "" });

  const handleAdd = async () => {
    await addMutation.mutate(form);
    setForm({ name: "", schedule: "", command: "" });
    setShowAdd(false);
    refetch();
  };

  const handleUpdate = async () => {
    if (!editJob) return;
    await updateMutation.mutate({ id: editJob.id, ...form });
    setEditJob(null);
    refetch();
  };

  const handleRun = async (id: string) => {
    await runMutation.mutate({ id });
    refetch();
  };

  const handleRemove = async (id: string) => {
    await removeMutation.mutate({ id });
    refetch();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Cron Jobs</h1>
        <div className="flex items-center gap-2">
          <button onClick={refetch} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
            <IconRefresh size={16} />
          </button>
          <button
            onClick={() => { setForm({ name: "", schedule: "", command: "" }); setShowAdd(true); }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-sm cursor-pointer"
          >
            <IconPlus size={14} /> Add
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading && <div className="p-4 text-sm text-muted-foreground">Loading...</div>}
        {!loading && data.length === 0 && (
          <div className="p-4 text-sm text-muted-foreground">No cron jobs configured</div>
        )}
        <div className="divide-y divide-border">
          {data.map((job) => (
            <div key={job.id} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/30">
              <IconCircleFilled
                size={8}
                className={job.enabled !== false ? "text-green-400" : "text-neutral-500"}
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{job.name || job.id}</div>
                <div className="text-xs text-muted-foreground font-mono">
                  {formatSchedule(job.schedule)} {job.command && `| ${job.command}`}
                </div>
              </div>
              {job.lastRun && (
                <span className="text-xs text-muted-foreground">
                  Last: {new Date(job.lastRun).toLocaleTimeString()}
                </span>
              )}
              <button
                onClick={() => handleRun(job.id)}
                className="p-1.5 rounded hover:bg-accent text-muted-foreground cursor-pointer"
                title="Run now"
              >
                <IconPlayerPlay size={16} />
              </button>
              <button
                onClick={() => {
                  setEditJob(job);
                  setForm({ name: job.name || "", schedule: formatSchedule(job.schedule), command: job.command || "" });
                }}
                className="p-1.5 rounded hover:bg-accent text-muted-foreground cursor-pointer"
                title="Edit"
              >
                <IconEdit size={16} />
              </button>
              <button
                onClick={() => handleRemove(job.id)}
                className="p-1.5 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive cursor-pointer"
                title="Delete"
              >
                <IconTrash size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(showAdd || editJob) && (
        <div className="modal-overlay" onClick={() => { setShowAdd(false); setEditJob(null); }}>
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-semibold mb-4">{editJob ? "Edit Cron Job" : "Add Cron Job"}</h2>
            <div className="space-y-3">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Name"
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none"
              />
              <input
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                placeholder="Schedule (e.g. */5 * * * *)"
                className="w-full bg-input rounded-md px-3 py-2 text-sm font-mono outline-none"
              />
              <input
                value={form.command}
                onChange={(e) => setForm({ ...form, command: e.target.value })}
                placeholder="Command"
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => { setShowAdd(false); setEditJob(null); }}
                className="px-3 py-1.5 text-sm rounded-md hover:bg-accent cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={editJob ? handleUpdate : handleAdd}
                className="px-3 py-1.5 text-sm rounded-md bg-primary text-primary-foreground cursor-pointer"
              >
                {editJob ? "Update" : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
