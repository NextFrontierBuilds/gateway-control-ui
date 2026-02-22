import { useMemo, useState } from "react";
import { IconChevronLeft, IconChevronRight, IconRefresh } from "@tabler/icons-react";
import { useRPC } from "../../lib/gateway-context";

interface CronJob {
  id: string;
  name?: string;
  schedule?: string;
  enabled?: boolean;
  lastStatus?: string;
  [key: string]: unknown;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface CronResponse {
  jobs?: CronJob[];
  [key: string]: unknown;
}

function extractJobs(data: CronResponse | undefined): CronJob[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.jobs)) return data.jobs;
  return [];
}

export default function CalendarView() {
  const { data: rawCron, refetch } = useRPC<CronResponse>("cron.list");
  const cronJobs = extractJobs(rawCron);
  const [monthOffset, setMonthOffset] = useState(0);

  const now = new Date();
  const viewDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);
    return days;
  }, [year, month]);

  const isToday = (day: number) =>
    day === now.getDate() && month === now.getMonth() && year === now.getFullYear();

  // Simple: show all active cron jobs on every day (since most are daily)
  const dailyJobs = cronJobs.filter((j) => j.enabled !== false);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Calendar</h1>
        <button onClick={refetch} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground cursor-pointer">
          <IconRefresh size={16} />
        </button>
      </div>

      <div className="flex items-center justify-between">
        <button onClick={() => setMonthOffset((o) => o - 1)} className="p-1 rounded hover:bg-accent cursor-pointer">
          <IconChevronLeft size={18} />
        </button>
        <span className="text-sm font-medium">
          {viewDate.toLocaleString("default", { month: "long", year: "numeric" })}
        </span>
        <button onClick={() => setMonthOffset((o) => o + 1)} className="p-1 rounded hover:bg-accent cursor-pointer">
          <IconChevronRight size={18} />
        </button>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-border">
          {DAYS.map((d) => (
            <div key={d} className="text-center text-xs text-muted-foreground py-2 font-medium">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7">
          {calendarDays.map((day, i) => (
            <div
              key={i}
              className={`min-h-[90px] border-b border-r border-border p-1.5 ${
                day === null ? "bg-accent/20" : ""
              } ${day && isToday(day) ? "ring-2 ring-primary/40 ring-inset" : ""}`}
            >
              {day !== null && (
                <>
                  <div className={`text-xs mb-1 ${isToday(day) ? "text-primary font-bold" : "text-muted-foreground"}`}>
                    {day}
                  </div>
                  {dailyJobs.slice(0, 3).map((job) => (
                    <div
                      key={job.id}
                      className={`text-[10px] px-1 py-0.5 rounded mb-0.5 truncate ${
                        job.lastStatus === "failed"
                          ? "bg-red-500/20 text-red-400"
                          : "bg-green-500/20 text-green-400"
                      }`}
                    >
                      {job.name || job.id}
                    </div>
                  ))}
                  {dailyJobs.length > 3 && (
                    <div className="text-[10px] text-muted-foreground">+{dailyJobs.length - 3} more</div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span><span className="inline-block w-2 h-2 rounded-full bg-green-400 mr-1" />Active</span>
        <span><span className="inline-block w-2 h-2 rounded-full bg-red-400 mr-1" />Failed</span>
        <span className="border border-primary/40 rounded px-1">Today</span>
      </div>
    </div>
  );
}
