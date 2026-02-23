import {
  IconDashboard,
  IconMessage,
  IconList,
  IconClock,
  IconSettings,
  IconTerminal,
  IconLayoutKanban,
  IconArticle,
  IconUsers,
  IconBrain,
  IconBuildingSkyscraper,
  IconCalendar,
  IconWebhook,
  IconChartBar,
  IconPuzzle,
  IconNetwork,
  IconShieldCheck,
  IconAdjustments,
} from "@tabler/icons-react";
import type { View } from "../App";

const GATEWAY_VIEWS: { id: View; label: string; icon: typeof IconDashboard }[] = [
  { id: "overview", label: "Overview", icon: IconDashboard },
  { id: "chat", label: "Chat", icon: IconMessage },
  { id: "sessions", label: "Sessions", icon: IconList },
  { id: "cron", label: "Cron Jobs", icon: IconClock },
  { id: "config", label: "Config", icon: IconSettings },
  { id: "logs", label: "Logs", icon: IconTerminal },
  { id: "skills", label: "Skills", icon: IconPuzzle },
  { id: "nodes", label: "Nodes", icon: IconNetwork },
  { id: "approvals", label: "Approvals", icon: IconShieldCheck },
];

const MISSION_VIEWS: { id: View; label: string; icon: typeof IconDashboard }[] = [
  { id: "status", label: "Status", icon: IconChartBar },
  { id: "tasks", label: "Tasks", icon: IconLayoutKanban },
  { id: "office", label: "Office", icon: IconBuildingSkyscraper },
  { id: "calendar", label: "Calendar", icon: IconCalendar },
  { id: "content", label: "Content", icon: IconArticle },
  { id: "crm", label: "CRM", icon: IconUsers },
  { id: "webhooks", label: "Webhooks", icon: IconWebhook },
  { id: "memory", label: "Memory", icon: IconBrain },
];

interface SidebarProps {
  currentView: View;
  onViewChange: (view: View) => void;
  isOpen?: boolean;
}

export default function Sidebar({ currentView, onViewChange, isOpen }: SidebarProps) {
  return (
    <nav className={`app-sidebar border-r border-border bg-card py-2 flex flex-col ${isOpen ? "is-open" : ""}`}>
      <div className="flex-1 overflow-y-auto">
        <Section label="Gateway" items={GATEWAY_VIEWS} current={currentView} onChange={onViewChange} />
        <div className="mx-3 my-2 border-t border-border" />
        <Section label="Mission Control" items={MISSION_VIEWS} current={currentView} onChange={onViewChange} />
      </div>
      <div className="mx-3 my-2 border-t border-border" />
      <button
        onClick={() => onViewChange("settings")}
        className={`flex w-full items-center gap-2 px-3 py-1.5 text-sm transition-colors rounded-none cursor-pointer ${
          currentView === "settings"
            ? "bg-accent text-accent-foreground font-medium"
            : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
        }`}
      >
        <IconAdjustments size={16} />
        Settings
      </button>
    </nav>
  );
}

function Section({
  label,
  items,
  current,
  onChange,
}: {
  label: string;
  items: { id: View; label: string; icon: typeof IconDashboard }[];
  current: View;
  onChange: (v: View) => void;
}) {
  return (
    <div>
      <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`flex w-full items-center gap-2 px-3 py-1.5 text-sm transition-colors rounded-none cursor-pointer ${
            current === id
              ? "bg-accent text-accent-foreground font-medium"
              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
          }`}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
    </div>
  );
}
