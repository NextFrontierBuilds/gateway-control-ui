import { IconRefresh, IconDownload, IconCircleFilled } from "@tabler/icons-react";
import { useRPC, useRPCMutation } from "../../lib/gateway-context";

interface Skill {
  name: string;
  version?: string;
  status?: string;
  description?: string;
  [key: string]: unknown;
}

interface SkillsStatus {
  skills?: Skill[];
  [key: string]: unknown;
}

export default function Skills() {
  const { data, loading, refetch } = useRPC<SkillsStatus>("skills.status");
  const updateMutation = useRPCMutation("skills.update");

  const skills = data?.skills || (Array.isArray(data) ? data as Skill[] : []);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Skills</h1>
        <button onClick={refetch} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
          <IconRefresh size={16} />
        </button>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading && <div className="p-4 text-sm text-muted-foreground">Loading...</div>}
        {!loading && skills.length === 0 && (
          <div className="p-4 text-sm text-muted-foreground">No skills installed</div>
        )}
        <div className="divide-y divide-border">
          {skills.map((skill) => (
            <div key={skill.name} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/30">
              <IconCircleFilled
                size={8}
                className={skill.status === "active" || skill.status === "installed" ? "text-green-400" : "text-neutral-500"}
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{skill.name}</div>
                <div className="text-xs text-muted-foreground">
                  {skill.version && `v${skill.version}`}
                  {skill.description && ` - ${skill.description}`}
                </div>
              </div>
              <button
                onClick={async () => { await updateMutation.mutate({ name: skill.name }); refetch(); }}
                className="p-1.5 rounded hover:bg-accent text-muted-foreground cursor-pointer"
                title="Update"
              >
                <IconDownload size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Raw JSON fallback */}
      {data && !Array.isArray(data) && !data.skills && (
        <div className="rounded-lg border border-border bg-card p-4">
          <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
