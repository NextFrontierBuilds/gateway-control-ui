import { useState, useCallback } from "react";
import {
  IconPlus,
  IconTrash,
  IconEdit,
  IconGripVertical,
} from "@tabler/icons-react";
import {
  DndContext,
  closestCenter,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useLocalQuery, useLocalMutation, newId } from "../../lib/storage";

interface Task {
  id: string;
  title: string;
  description?: string;
  status: "backlog" | "todo" | "running" | "done";
  priority?: "low" | "medium" | "high";
  createdAt: number;
}

const COLUMNS: { id: Task["status"]; label: string; color: string }[] = [
  { id: "backlog", label: "Backlog", color: "border-t-neutral-500" },
  { id: "todo", label: "To Do", color: "border-t-blue-500" },
  { id: "running", label: "Running", color: "border-t-yellow-500" },
  { id: "done", label: "Done", color: "border-t-green-500" },
];

export default function Tasks() {
  const { data: tasks } = useLocalQuery<Task>("tasks");
  const { create, update, remove } = useLocalMutation<Task>("tasks");
  const [showAdd, setShowAdd] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [form, setForm] = useState({ title: "", description: "", priority: "medium" as Task["priority"] });
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleAdd = useCallback(async () => {
    await create({
      id: newId(),
      title: form.title,
      description: form.description,
      status: "backlog",
      priority: form.priority,
      createdAt: Date.now(),
    } as Task);
    setForm({ title: "", description: "", priority: "medium" });
    setShowAdd(false);
  }, [create, form]);

  const handleUpdate = useCallback(async () => {
    if (!editTask) return;
    await update({ ...editTask, title: form.title, description: form.description, priority: form.priority });
    setEditTask(null);
  }, [update, editTask, form]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    // Check if dropped on a column
    const targetColumn = COLUMNS.find((c) => c.id === overId);
    if (targetColumn) {
      const task = tasks.find((t) => t.id === taskId);
      if (task && task.status !== targetColumn.id) {
        update({ ...task, status: targetColumn.id });
      }
    }
  };

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-3 border-b border-border">
        <h1 className="text-lg font-semibold">Tasks</h1>
        <button
          onClick={() => { setForm({ title: "", description: "", priority: "medium" }); setShowAdd(true); }}
          className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-sm cursor-pointer"
        >
          <IconPlus size={14} /> Add Task
        </button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 overflow-x-auto p-4">
          <div className="flex gap-4 min-w-max h-full">
            {COLUMNS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.id);
              return (
                <div
                  key={col.id}
                  className={`w-72 flex flex-col rounded-lg border border-border bg-card border-t-2 ${col.color}`}
                >
                  <div className="px-3 py-2 border-b border-border flex items-center justify-between">
                    <span className="text-sm font-medium">{col.label}</span>
                    <span className="text-xs text-muted-foreground">{colTasks.length}</span>
                  </div>
                  <SortableContext
                    items={colTasks.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                    id={col.id}
                  >
                    <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[100px]" data-column={col.id}>
                      {colTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onEdit={() => {
                            setEditTask(task);
                            setForm({ title: task.title, description: task.description || "", priority: task.priority || "medium" });
                          }}
                          onDelete={() => remove(task.id)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </div>
              );
            })}
          </div>
        </div>

        <DragOverlay>
          {activeTask && (
            <div className="w-72 rounded-md border border-border bg-card p-3 shadow-lg opacity-90">
              <div className="text-sm font-medium">{activeTask.title}</div>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Add/Edit Modal */}
      {(showAdd || editTask) && (
        <div className="modal-overlay" onClick={() => { setShowAdd(false); setEditTask(null); }}>
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-semibold mb-4">{editTask ? "Edit Task" : "New Task"}</h2>
            <div className="space-y-3">
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Task title"
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none"
                autoFocus
              />
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Description"
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none resize-none h-24"
              />
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as Task["priority"] })}
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => { setShowAdd(false); setEditTask(null); }}
                className="px-3 py-1.5 text-sm rounded-md hover:bg-accent cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={editTask ? handleUpdate : handleAdd}
                disabled={!form.title.trim()}
                className="px-3 py-1.5 text-sm rounded-md bg-primary text-primary-foreground cursor-pointer disabled:opacity-50"
              >
                {editTask ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TaskCard({ task, onEdit, onDelete }: { task: Task; onEdit: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const priorityColor = {
    high: "bg-red-500/20 text-red-400",
    medium: "bg-yellow-500/20 text-yellow-400",
    low: "bg-blue-500/20 text-blue-400",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-md border border-border bg-popover p-3 group ${task.status === "running" ? "card-running" : ""}`}
    >
      <div className="flex items-start gap-2">
        <button {...attributes} {...listeners} className="mt-0.5 cursor-grab text-muted-foreground opacity-0 group-hover:opacity-100">
          <IconGripVertical size={14} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium">{task.title}</div>
          {task.description && (
            <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</div>
          )}
          {task.priority && (
            <span className={`inline-block mt-1.5 text-[10px] px-1.5 py-0.5 rounded ${priorityColor[task.priority]}`}>
              {task.priority}
            </span>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100">
          <button onClick={onEdit} className="p-1 rounded hover:bg-accent text-muted-foreground cursor-pointer">
            <IconEdit size={13} />
          </button>
          <button onClick={onDelete} className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive cursor-pointer">
            <IconTrash size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
