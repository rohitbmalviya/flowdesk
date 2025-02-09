import { StickyNote, Phone, Mail, Calendar } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { ActivityRow } from "@/lib/actions/clients";

const ACTIVITY_CONFIG = {
  NOTE: { icon: StickyNote, color: "text-muted-foreground", bg: "bg-muted/50", label: "Note" },
  CALL: { icon: Phone, color: "text-sky-600", bg: "bg-sky-50", label: "Call" },
  EMAIL: { icon: Mail, color: "text-indigo-600", bg: "bg-indigo-50", label: "Email" },
  MEETING: { icon: Calendar, color: "text-amber-600", bg: "bg-amber-50", label: "Meeting" },
} as const;

interface ActivityTimelineProps {
  activities: ActivityRow[];
}

export function ActivityTimeline({ activities }: ActivityTimelineProps) {
  if (activities.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-2 text-center">
        No activities logged yet.
      </p>
    );
  }

  return (
    <ul className="space-y-3" role="list" aria-label="Activity timeline">
      {activities.map((activity, i) => {
        const typeKey = activity.type as keyof typeof ACTIVITY_CONFIG;
        const config = ACTIVITY_CONFIG[typeKey] ?? ACTIVITY_CONFIG.NOTE;
        const Icon = config.icon;

        return (
          <li key={activity.id} className="flex gap-3">
            {/* Timeline connector */}
            <div className="flex flex-col items-center">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${config.bg}`}>
                <Icon size={13} className={config.color} />
              </div>
              {i < activities.length - 1 && (
                <div className="w-px flex-1 bg-border mt-1" />
              )}
            </div>
            {/* Content */}
            <div className="flex-1 min-w-0 pb-3">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-semibold ${config.color}`}>{config.label}</span>
                <span className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(activity.createdAt, { addSuffix: true })}
                </span>
              </div>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {activity.content}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
