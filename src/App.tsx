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
  const hasGatewayUrl = !!localStorage.getItem("gateway-url");
  const hasGatewayToken = !!localStorage.getItem("gateway-token");
  const loc = window.location;
  const isLocal = loc.hostname === "localhost" || loc.hostname === "127.0.0.1" || loc.port === "5173" || loc.port === "5174" || loc.port === "5175";
  // First-run on a deployed host: show settings to configure connection
  if (!isLocal && (!hasGatewayUrl || !hasGatewayToken)) return "settings";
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
