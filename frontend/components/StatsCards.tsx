import { CheckCircle2, ListChecks, Percent, XCircle } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { cn } from "@/lib/utils";

interface StatsCardsProps {
  total: number;
  imported: number;
  skipped: number;
  successRate: number;
}

export function StatsCards({ total, imported, skipped, successRate }: StatsCardsProps) {
  const items = [
    {
      label: "Total Rows",
      value: total,
      icon: ListChecks,
      tone: "text-ink",
    },
    {
      label: "Imported",
      value: imported,
      icon: CheckCircle2,
      tone: "text-accent",
    },
    {
      label: "Skipped",
      value: skipped,
      icon: XCircle,
      tone: "text-warn",
    },
    {
      label: "Success Rate",
      value: `${successRate}%`,
      icon: Percent,
      tone: "text-accent",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="flex items-center gap-3 pt-5">
            <div className={cn("rounded-lg bg-bg-alt p-2", item.tone)}>
              <item.icon size={18} />
            </div>
            <div>
              <p className="font-display text-xl font-semibold text-ink">
                {item.value}
              </p>
              <p className="text-xs text-ink-muted">{item.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
