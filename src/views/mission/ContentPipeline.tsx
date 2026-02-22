import { useState, useCallback } from "react";
import {
  IconPlus,
  IconTrash,
  IconChevronRight,
  IconX,
} from "@tabler/icons-react";
import { useLocalQuery, useLocalMutation, newId } from "../../lib/storage";

interface ContentItem {
  id: string;
  title: string;
  description?: string;
  stage: string;
  scriptContent?: string;
  createdAt: number;
}

const STAGES = [
  { id: "ideas", label: "Ideas", color: "border-t-purple-500" },
  { id: "script", label: "Script", color: "border-t-blue-500" },
  { id: "thumbnail", label: "Thumbnail", color: "border-t-green-500" },
  { id: "filming", label: "Filming", color: "border-t-yellow-500" },
  { id: "published", label: "Published", color: "border-t-emerald-500" },
];

export default function ContentPipeline() {
  const { data: items } = useLocalQuery<ContentItem>("contentItems");
  const { create, update, remove } = useLocalMutation<ContentItem>("contentItems");
  const [showAdd, setShowAdd] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);
  const [form, setForm] = useState({ title: "", description: "" });

  const handleAdd = useCallback(async () => {
    await create({
      id: newId(),
      title: form.title,
      description: form.description,
      stage: "ideas",
      createdAt: Date.now(),
    } as ContentItem);
    setForm({ title: "", description: "" });
    setShowAdd(false);
  }, [create, form]);

  const moveToNextStage = useCallback(async (item: ContentItem) => {
    const idx = STAGES.findIndex((s) => s.id === item.stage);
    if (idx < STAGES.length - 1) {
      const updated = { ...item, stage: STAGES[idx + 1].id };
      await update(updated);
      if (selectedItem?.id === item.id) setSelectedItem(updated);
    }
  }, [update, selectedItem]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-3 border-b border-border">
        <h1 className="text-lg font-semibold">Content Pipeline</h1>
        <button
          onClick={() => { setForm({ title: "", description: "" }); setShowAdd(true); }}
          className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-sm cursor-pointer"
        >
          <IconPlus size={14} /> Add
        </button>
      </div>

      <div className="flex-1 overflow-x-auto p-4">
        <div className="flex gap-4 min-w-max h-full">
          {STAGES.map((stage) => {
            const stageItems = items.filter((item) => item.stage === stage.id);
            return (
              <div
                key={stage.id}
                className={`w-64 flex flex-col rounded-lg border border-border bg-card border-t-2 ${stage.color}`}
              >
                <div className="px-3 py-2 border-b border-border flex items-center justify-between">
                  <span className="text-sm font-medium">{stage.label}</span>
                  <span className="text-xs text-muted-foreground">{stageItems.length}</span>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                  {stageItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedItem(item)}
                      className="rounded-md border border-border bg-popover p-3 cursor-pointer hover:bg-accent/30 group"
                    >
                      <div className="text-sm font-medium">{item.title}</div>
                      {item.description && (
                        <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.description}</div>
                      )}
                      <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100">
                        {stage.id !== "published" && (
                          <button
                            onClick={(e) => { e.stopPropagation(); moveToNextStage(item); }}
                            className="p-1 rounded hover:bg-accent text-muted-foreground cursor-pointer"
                            title="Move to next stage"
                          >
                            <IconChevronRight size={14} />
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); remove(item.id); }}
                          className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detail Panel */}
      {selectedItem && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setSelectedItem(null)} />
          <div className="detail-panel bg-card border-l border-border z-50 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Content Details</h2>
              <button onClick={() => setSelectedItem(null)} className="p-1 rounded hover:bg-accent cursor-pointer">
                <IconX size={16} />
              </button>
            </div>
            <input
              value={selectedItem.title}
              onChange={(e) => {
                const updated = { ...selectedItem, title: e.target.value };
                setSelectedItem(updated);
                update(updated);
              }}
              className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none"
            />
            <textarea
              value={selectedItem.description || ""}
              onChange={(e) => {
                const updated = { ...selectedItem, description: e.target.value };
                setSelectedItem(updated);
                update(updated);
              }}
              placeholder="Description"
              className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none resize-none h-24"
            />
            <div>
              <label className="text-xs text-muted-foreground">Stage</label>
              <select
                value={selectedItem.stage}
                onChange={(e) => {
                  const updated = { ...selectedItem, stage: e.target.value };
                  setSelectedItem(updated);
                  update(updated);
                }}
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none mt-1"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Script Content</label>
              <textarea
                value={selectedItem.scriptContent || ""}
                onChange={(e) => {
                  const updated = { ...selectedItem, scriptContent: e.target.value };
                  setSelectedItem(updated);
                  update(updated);
                }}
                placeholder="Write your script here..."
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none resize-none h-48 font-mono mt-1"
              />
            </div>
          </div>
        </>
      )}

      {/* Add Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-semibold mb-4">New Content</h2>
            <div className="space-y-3">
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Title"
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none"
                autoFocus
              />
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Description"
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none resize-none h-20"
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 text-sm rounded-md hover:bg-accent cursor-pointer">Cancel</button>
              <button
                onClick={handleAdd}
                disabled={!form.title.trim()}
                className="px-3 py-1.5 text-sm rounded-md bg-primary text-primary-foreground cursor-pointer disabled:opacity-50"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
