import { useCallback, useEffect, useState } from "react";
import { GatewayProvider } from "./lib/gateway-context";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import { seedAll } from "./lib/seed-data";

// Gateway views
import Overview from "./views/gateway/Overview";
import Chat from "./views/gateway/Chat";
import Sessions from "./views/gateway/Sessions";
import Cron from "./views/gateway/Cron";
import Config from "./views/gateway/Config";
import Logs from "./views/gateway/Logs";
import Skills from "./views/gateway/Skills";
import Nodes from "./views/gateway/Nodes";
import Approvals from "./views/gateway/Approvals";

// Mission control views
import StatusDashboard from "./views/mission/StatusDashboard";
import Tasks from "./views/mission/Tasks";
import OfficeView from "./views/mission/OfficeView";
import CalendarView from "./views/mission/CalendarView";
import ContentPipeline from "./views/mission/ContentPipeline";
import CRM from "./views/mission/CRM";
import WebhookMonitor from "./views/mission/WebhookMonitor";
import MemoryBrowser from "./views/mission/MemoryBrowser";

// Settings
import Settings from "./views/Settings";

export type View =
  // Gateway
  | "overview" | "chat" | "sessions" | "cron" | "config" | "logs" | "skills" | "nodes" | "approvals"
  // Mission
  | "status" | "tasks" | "office" | "calendar" | "content" | "crm" | "webhooks" | "memory"
  // System
  | "settings";

const VIEWS: Record<View, React.FC> = {
  overview: Overview,
  chat: Chat,
  sessions: Sessions,
  cron: Cron,
  config: Config,
  logs: Logs,
  skills: Skills,
  nodes: Nodes,
  approvals: Approvals,
  status: StatusDashboard,
  tasks: Tasks,
  office: OfficeView,
  calendar: CalendarView,
  content: ContentPipeline,
  crm: CRM,
  webhooks: WebhookMonitor,
  memory: MemoryBrowser,
  settings: Settings,
};

function getInitialView(): View {
  // AuthGate handles first-run config on deployed hosts (gateway URL + token
  // are injected into localStorage after password login), so we always start
  // on overview. Settings remains accessible from the sidebar for manual config.
  return "overview";
}

export default function App() {
  const [currentView, setCurrentView] = useState<View>(getInitialView);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const ViewComponent = VIEWS[currentView];

  const handleViewChange = useCallback((view: View) => {
    setCurrentView(view);
    setSidebarOpen(false);
  }, []);

  // Auto-seed on first load if stores are empty
  useEffect(() => {
    seedAll().then((r) => {
      if (r.leads > 0 || r.tasks > 0) {
        console.log(`[seed] Imported ${r.leads} leads, ${r.tasks} tasks`);
        window.dispatchEvent(new Event("storage-seeded"));
      }
    });
  }, []);

  return (
    <GatewayProvider>
      <div className="app-layout">
        <Header onMenuToggle={() => setSidebarOpen((o) => !o)} />
        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <Sidebar
          currentView={currentView}
          onViewChange={handleViewChange}
          isOpen={sidebarOpen}
        />
        <main className="app-main">
          <ViewComponent />
        </main>
      </div>
    </GatewayProvider>
  );
}
