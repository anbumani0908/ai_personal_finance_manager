import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SummaryCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  trend?: {
    value: number;
    label: string;
  };
  variant?: "default" | "income" | "expense" | "savings";
}

export function SummaryCard({ title, value, icon, trend, variant = "default" }: SummaryCardProps) {
  const variantStyles = {
    default: "bg-card",
    income: "bg-income/10 border-income/20",
    expense: "bg-expense/10 border-expense/20",
    savings: "bg-savings/10 border-savings/20",
  };

  const iconStyles = {
    default: "bg-primary/10 text-primary",
    income: "bg-income/20 text-income",
    expense: "bg-expense/20 text-expense",
    savings: "bg-savings/20 text-savings",
  };

  return (
    <Card className={cn("transition-all hover:shadow-md", variantStyles[variant])}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            {trend && (
              <p
                className={cn(
                  "text-xs font-medium",
                  trend.value >= 0 ? "text-income" : "text-expense"
                )}
              >
                {trend.value >= 0 ? "+" : ""}
                {trend.value.toFixed(1)}% {trend.label}
              </p>
            )}
          </div>
          <div className={cn("rounded-lg p-2.5", iconStyles[variant])}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}
