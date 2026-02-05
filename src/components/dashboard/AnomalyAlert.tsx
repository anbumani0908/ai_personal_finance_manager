import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAnomalyTransactions } from "@/hooks/useFinancialSummary";
import { formatCurrency } from "@/lib/constants";

export function AnomalyAlert() {
  const { data: anomalies } = useAnomalyTransactions();

  if (!anomalies?.length) {
    return null;
  }

  const recentAnomalies = anomalies.slice(0, 3);
  const totalAnomalyAmount = anomalies.reduce((sum, t) => sum + Number(t.amount), 0);

  return (
    <Alert className="border-warning/50 bg-warning/10">
      <AlertTriangle className="h-5 w-5 text-warning" />
      <AlertTitle className="text-warning">Unusual Spending Detected</AlertTitle>
      <AlertDescription className="mt-2">
        <p className="text-sm text-muted-foreground">
          We found {anomalies.length} transaction{anomalies.length > 1 ? "s" : ""} with
          unusually high amounts totaling {formatCurrency(totalAnomalyAmount)}.
        </p>
        <ul className="mt-2 space-y-1">
          {recentAnomalies.map((t) => (
            <li key={t.id} className="text-sm">
              • {t.anomaly_reason || "High spending"}: {formatCurrency(t.amount)}
            </li>
          ))}
        </ul>
        <Button variant="link" className="mt-2 h-auto p-0 text-warning" asChild>
          <Link to="/insights" className="flex items-center gap-1">
            View all anomalies
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </AlertDescription>
    </Alert>
  );
}
