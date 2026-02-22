import { useEffect, useState } from "react";
import { IconBolt, IconCircleFilled } from "@tabler/icons-react";
import { useConnected } from "../lib/gateway-context";

export default function Header() {
  const connected = useConnected();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const assistantName =
    (window as unknown as Record<string, string>).__CLAWDBOT_ASSISTANT_NAME__ || "Clawdbot";

  return (
    <header className="app-header flex items-center justify-between px-4 border-b border-border bg-card">
      <div className="flex items-center gap-2">
        <IconBolt size={20} className="text-primary" />
        <span className="font-semibold text-sm">{assistantName}</span>
        <span className="text-xs text-muted-foreground">Gateway Control</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs font-mono text-muted-foreground">
          {time.toLocaleTimeString()}
        </span>
        <div className="flex items-center gap-1.5">
          <IconCircleFilled
            size={8}
            className={connected ? "text-green-400" : "text-red-400"}
          />
          <span className="text-xs text-muted-foreground">
            {connected ? "Connected" : "Disconnected"}
          </span>
        </div>
      </div>
    </header>
  );
}
