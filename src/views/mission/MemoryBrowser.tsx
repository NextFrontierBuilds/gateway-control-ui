import { useCallback, useEffect, useState } from "react";
import {
  IconBrain,
  IconCalendar,
  IconSearch,
  IconRefresh,
  IconArrowLeft,
} from "@tabler/icons-react";
import { listMemoryFiles, readMemoryFile, type MemoryFile } from "../../lib/sidecar-client";

export default function MemoryBrowser() {
  const [files, setFiles] = useState<MemoryFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedFile, setSelectedFile] = useState<MemoryFile | null>(null);
  const [content, setContent] = useState<string | null>(null);
  const [contentLoading, setContentLoading] = useState(false);

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listMemoryFiles();
      setFiles(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to connect to memory sidecar");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFiles(); }, [fetchFiles]);

  const handleSelect = useCallback(async (file: MemoryFile) => {
    setSelectedFile(file);
    setContentLoading(true);
    try {
      const text = await readMemoryFile(file.path);
      setContent(text);
    } catch {
      setContent("Failed to read file");
    } finally {
      setContentLoading(false);
    }
  }, []);

  const filtered = files.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  if (selectedFile) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-3 px-6 py-3 border-b border-border">
          <button onClick={() => { setSelectedFile(null); setContent(null); }} className="p-1 rounded hover:bg-accent cursor-pointer">
            <IconArrowLeft size={18} />
          </button>
          <div>
            <div className="text-sm font-semibold">{selectedFile.name}</div>
            <div className="text-xs text-muted-foreground">{selectedFile.path}</div>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6">
          {contentLoading ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
          ) : (
            <pre className="text-sm font-mono whitespace-pre-wrap text-foreground leading-relaxed">{content}</pre>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Memory Browser</h1>
        <button onClick={fetchFiles} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
          <IconRefresh size={16} />
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search memory files..."
          className="w-full bg-input rounded-md pl-9 pr-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
          <div className="text-xs mt-1 text-muted-foreground">
            Make sure the sidecar server is running: <code className="text-foreground">node sidecar/server.mjs</code>
          </div>
        </div>
      )}

      {loading && <div className="text-sm text-muted-foreground">Loading files...</div>}

      {/* File grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((file) => (
          <button
            key={file.path}
            onClick={() => handleSelect(file)}
            className="rounded-lg border border-border bg-card p-4 text-left hover:bg-accent/30 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2 mb-2">
              {file.type === "main" ? (
                <IconBrain size={16} className="text-purple-400" />
              ) : (
                <IconCalendar size={16} className="text-blue-400" />
              )}
              <span className="text-sm font-medium truncate">{file.name}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className={`px-1.5 py-0.5 rounded ${file.type === "main" ? "bg-purple-500/20 text-purple-400" : "bg-blue-500/20 text-blue-400"}`}>
                {file.type === "main" ? "Long-term" : "Daily Log"}
              </span>
              {file.modified && <span>{new Date(file.modified).toLocaleDateString()}</span>}
            </div>
          </button>
        ))}
      </div>

      <div className="text-xs text-muted-foreground">
        {filtered.length} of {files.length} files
      </div>
    </div>
  );
}
