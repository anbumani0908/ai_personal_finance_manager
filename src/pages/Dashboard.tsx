import { Link } from "react-router-dom";
import { Plus, Wallet, TrendingUp, TrendingDown, PiggyBank } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLayout } from "@/components/layout/AppLayout";
import { SummaryCard } from "@/components/dashboard/SummaryCard";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { CategoryBreakdownChart } from "@/components/dashboard/CategoryBreakdownChart";
import { AnomalyAlert } from "@/components/dashboard/AnomalyAlert";
import { TransactionModal } from "@/components/transactions/TransactionModal";
import { useCurrentMonthSummary } from "@/hooks/useFinancialSummary";
import { formatCurrency, MONTH_NAMES } from "@/lib/constants";

export default function Dashboard() {
  const { data: summary, isLoading } = useCurrentMonthSummary();
  const currentMonth = MONTH_NAMES[new Date().getMonth()];
  const currentYear = new Date().getFullYear();

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Your financial overview for {currentMonth} {currentYear}
            </p>
          </div>
          <div className="flex gap-2">
            <TransactionModal
              trigger={
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Transaction
                </Button>
              }
            />
            <Button variant="outline" asChild>
              <Link to="/reports">View Reports</Link>
            </Button>
          </div>
        </div>

        {/* Anomaly Alert */}
        <AnomalyAlert />

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading ? (
            <>
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-32 rounded-lg" />
              ))}
            </>
          ) : (
            <>
              <SummaryCard
                title="Total Balance"
                value={formatCurrency(summary?.balance || 0)}
                icon={<Wallet className="h-5 w-5" />}
                variant="default"
              />
              <SummaryCard
                title="Monthly Income"
                value={formatCurrency(summary?.income || 0)}
                icon={<TrendingUp className="h-5 w-5" />}
                variant="income"
              />
              <SummaryCard
                title="Monthly Expenses"
                value={formatCurrency(summary?.expenses || 0)}
                icon={<TrendingDown className="h-5 w-5" />}
                variant="expense"
              />
              <SummaryCard
                title="Monthly Savings"
                value={formatCurrency(summary?.savings || 0)}
                icon={<PiggyBank className="h-5 w-5" />}
                variant="savings"
              />
            </>
          )}
        </div>

        {/* Charts and Recent Transactions */}
        <div className="grid gap-6 lg:grid-cols-2">
          <RecentTransactions />
          <CategoryBreakdownChart />
        </div>
      </div>
    </AppLayout>
  );
}
