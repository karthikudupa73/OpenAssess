import type { HeatmapItem } from "@/lib/types";
import { normalizeHeatmapItems } from "@/lib/heatmap";
import { ProgressBar } from "./ui";

const BAR_COLORS = [
  "bg-indigo-500",
  "bg-violet-500",
  "bg-sky-500",
  "bg-teal-500",
  "bg-amber-500",
];

export function TopicPerformance({ items }: { items: HeatmapItem[] }) {
  const uniqueItems = normalizeHeatmapItems(items);

  if (uniqueItems.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No assessments yet. Complete a quiz to see your topic mastery.
      </p>
    );
  }

  return (
    <ul className="space-y-5">
      {uniqueItems.map((item, index) => (
        <li key={`${item.topic}-${index}`}>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-800">{item.topic}</span>
            <span className="font-semibold tabular-nums text-slate-900">
              {item.avg_score}%
            </span>
          </div>
          <ProgressBar
            value={item.avg_score}
            className={BAR_COLORS[index % BAR_COLORS.length]}
          />
          <p className="mt-1 text-xs text-slate-500">
            {item.attempts} attempt{item.attempts === 1 ? "" : "s"}
          </p>
        </li>
      ))}
    </ul>
  );
}
