import { useState, useCallback } from "react";
import { IconPlus, IconTrash, IconX, IconCircleFilled } from "@tabler/icons-react";
import { useLocalQuery, useLocalMutation, newId } from "../../lib/storage";

interface Lead {
  id: string;
  name: string;
  company?: string;
  contact?: string;
  notes?: string;
  nextAction?: string;
  category: string;
  status: string;
  createdAt: number;
}

const CATEGORIES = [
  "strykr-labs", "fundraising", "partners", "advisors", "investors", "hackathons",
];

const STATUSES = [
  { id: "new", label: "New", color: "bg-blue-500/20 text-blue-400" },
  { id: "contacted", label: "Contacted", color: "bg-yellow-500/20 text-yellow-400" },
  { id: "meeting", label: "Meeting", color: "bg-purple-500/20 text-purple-400" },
  { id: "negotiating", label: "Negotiating", color: "bg-orange-500/20 text-orange-400" },
  { id: "closed", label: "Closed", color: "bg-green-500/20 text-green-400" },
  { id: "lost", label: "Lost", color: "bg-red-500/20 text-red-400" },
];

export default function CRM() {
  const { data: leads } = useLocalQuery<Lead>("leads");
  const { create, update, remove } = useLocalMutation<Lead>("leads");
  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "", company: "", contact: "", notes: "", nextAction: "", category: CATEGORIES[0], status: "new",
  });

  const filtered = activeCategory === "all" ? leads : leads.filter((l) => l.category === activeCategory);

  const handleAdd = useCallback(async () => {
    await create({
      id: newId(),
      ...form,
      createdAt: Date.now(),
    } as Lead);
    setForm({ name: "", company: "", contact: "", notes: "", nextAction: "", category: CATEGORIES[0], status: "new" });
    setShowAdd(false);
  }, [create, form]);

  const getStatusStyle = (status: string) => STATUSES.find((s) => s.id === status)?.color || "bg-neutral-500/20 text-neutral-400";
  const getStatusLabel = (status: string) => STATUSES.find((s) => s.id === status)?.label || status;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-3 border-b border-border">
        <h1 className="text-lg font-semibold">CRM</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-sm cursor-pointer"
        >
          <IconPlus size={14} /> Add Lead
        </button>
      </div>

      {/* Category tabs */}
      <div className="flex gap-1 px-6 py-2 border-b border-border overflow-x-auto">
        <Tab label="All" count={leads.length} active={activeCategory === "all"} onClick={() => setActiveCategory("all")} />
        {CATEGORIES.map((cat) => {
          const count = leads.filter((l) => l.category === cat).length;
          return <Tab key={cat} label={cat} count={count} active={activeCategory === cat} onClick={() => setActiveCategory(cat)} />;
        })}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground border-b border-border sticky top-0 bg-card">
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Company</th>
              <th className="px-4 py-2">Contact</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Next Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((lead) => (
              <tr
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className="hover:bg-accent/30 cursor-pointer"
              >
                <td className="px-4 py-2.5 font-medium">{lead.name}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{lead.company || "-"}</td>
                <td className="px-4 py-2.5 text-muted-foreground text-xs">{lead.contact || "-"}</td>
                <td className="px-4 py-2.5">
                  <span className={`text-xs px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${getStatusStyle(lead.status)}`}>
                    <IconCircleFilled size={6} />
                    {getStatusLabel(lead.status)}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-muted-foreground text-xs">{lead.nextAction || "-"}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No leads</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Detail Panel */}
      {selectedLead && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setSelectedLead(null)} />
          <div className="detail-panel bg-card border-l border-border z-50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Lead Details</h2>
              <button onClick={() => setSelectedLead(null)} className="p-1 rounded hover:bg-accent cursor-pointer">
                <IconX size={16} />
              </button>
            </div>
            {(["name", "company", "contact", "nextAction"] as const).map((field) => (
              <div key={field}>
                <label className="text-xs text-muted-foreground capitalize">{field === "nextAction" ? "Next Action" : field}</label>
                <input
                  value={(selectedLead[field] as string) || ""}
                  onChange={(e) => {
                    const updated = { ...selectedLead, [field]: e.target.value };
                    setSelectedLead(updated);
                    update(updated);
                  }}
                  className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none mt-1"
                />
              </div>
            ))}
            <div>
              <label className="text-xs text-muted-foreground">Category</label>
              <select
                value={selectedLead.category}
                onChange={(e) => {
                  const updated = { ...selectedLead, category: e.target.value };
                  setSelectedLead(updated);
                  update(updated);
                }}
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none mt-1"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Status</label>
              <select
                value={selectedLead.status}
                onChange={(e) => {
                  const updated = { ...selectedLead, status: e.target.value };
                  setSelectedLead(updated);
                  update(updated);
                }}
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none mt-1"
              >
                {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Notes</label>
              <textarea
                value={selectedLead.notes || ""}
                onChange={(e) => {
                  const updated = { ...selectedLead, notes: e.target.value };
                  setSelectedLead(updated);
                  update(updated);
                }}
                className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none resize-none h-24 mt-1"
              />
            </div>
            <button
              onClick={() => { remove(selectedLead.id); setSelectedLead(null); }}
              className="flex items-center gap-1 text-xs text-destructive hover:underline cursor-pointer"
            >
              <IconTrash size={13} /> Delete Lead
            </button>
          </div>
        </>
      )}

      {/* Add Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-sm font-semibold mb-4">New Lead</h2>
            <div className="space-y-3">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none" autoFocus />
              <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Company" className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none" />
              <input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="Email / Phone" className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none" />
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full bg-input rounded-md px-3 py-2 text-sm outline-none">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 text-sm rounded-md hover:bg-accent cursor-pointer">Cancel</button>
              <button onClick={handleAdd} disabled={!form.name.trim()} className="px-3 py-1.5 text-sm rounded-md bg-primary text-primary-foreground cursor-pointer disabled:opacity-50">Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Tab({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded-md text-xs whitespace-nowrap cursor-pointer ${
        active ? "bg-accent text-foreground font-medium" : "text-muted-foreground hover:bg-accent/50"
      }`}
    >
      {label} <span className="text-muted-foreground">({count})</span>
    </button>
  );
}
