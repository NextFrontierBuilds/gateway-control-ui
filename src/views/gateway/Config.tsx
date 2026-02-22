import { useCallback, useEffect, useState } from "react";
import { IconRefresh, IconDeviceFloppy } from "@tabler/icons-react";
import { useRPC, useRPCMutation } from "../../lib/gateway-context";

interface ConfigResponse {
  raw?: string;
  path?: string;
  [key: string]: unknown;
}

function extractConfigText(data: ConfigResponse | undefined): string {
  if (!data) return "";
  // Gateway returns { raw: "...", path: "..." } where raw is the JSON string
  if (typeof data.raw === "string") {
    try {
      // Pretty-print the raw JSON
      return JSON.stringify(JSON.parse(data.raw), null, 2);
    } catch {
      return data.raw;
    }
  }
  // Fallback: stringify the whole response
  return JSON.stringify(data, null, 2);
}

export default function Config() {
  const { data, loading, refetch } = useRPC<ConfigResponse>("config.get");
  const saveMutation = useRPCMutation("config.set");
  const [editText, setEditText] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setEditText(extractConfigText(data));
      setDirty(false);
    }
  }, [data]);

  const handleSave = useCallback(async () => {
    try {
      const parsed = JSON.parse(editText);
      await saveMutation.mutate({ config: parsed });
      setSaveStatus("Saved");
      setDirty(false);
      setTimeout(() => setSaveStatus(null), 2000);
      refetch();
    } catch (e) {
      setSaveStatus(e instanceof SyntaxError ? "Invalid JSON" : "Save failed");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }, [editText, saveMutation, refetch]);

  return (
    <div className="p-6 space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Configuration</h1>
        <div className="flex items-center gap-2">
          {saveStatus && (
            <span className={`text-xs ${saveStatus === "Saved" ? "text-green-400" : "text-red-400"}`}>
              {saveStatus}
            </span>
          )}
          <button onClick={refetch} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
            <IconRefresh size={16} />
          </button>
          <button
            onClick={handleSave}
            disabled={!dirty}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm cursor-pointer ${
              dirty ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            <IconDeviceFloppy size={14} /> Save
          </button>
        </div>
      </div>

      {data?.path && (
        <div className="text-xs text-muted-foreground font-mono">{data.path}</div>
      )}

      {loading ? (
        <div className="text-sm text-muted-foreground">Loading configuration...</div>
      ) : (
        <textarea
          value={editText}
          onChange={(e) => { setEditText(e.target.value); setDirty(true); }}
          className="flex-1 bg-input rounded-lg p-4 text-sm font-mono outline-none resize-none min-h-[400px]"
          spellCheck={false}
        />
      )}
    </div>
  );
}
