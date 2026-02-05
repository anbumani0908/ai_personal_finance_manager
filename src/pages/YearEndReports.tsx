import { useState } from "react";
import { Download, FileText, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLayout } from "@/components/layout/AppLayout";
import { SummaryCard } from "@/components/dashboard/SummaryCard";
import { useYearlySummary } from "@/hooks/useFinancialSummary";
import { formatCurrency, MONTH_NAMES, TRANSACTION_CATEGORIES } from "@/lib/constants";
import { TrendingUp, TrendingDown, PiggyBank, Trophy, Calendar } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--chart-6))",
  "hsl(var(--chart-7))",
  "hsl(var(--chart-8))",
  "hsl(var(--chart-9))",
];

export default function YearEndReports() {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const { data: summary, isLoading } = useYearlySummary(selectedYear);

  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  // Prepare monthly data for bar chart
  const monthlyData = MONTH_NAMES.map((month, index) => {
    const transactions = summary?.transactions?.filter((t) => {
      const date = new Date(t.date);
      return date.getMonth() === index;
    }) || [];

    const income = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const expenses = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    return {
      month: month.substring(0, 3),
      income,
      expenses,
    };
  });

  // Prepare category data for pie chart
  const categoryData = summary?.categoryBreakdown?.map((item) => ({
    name: TRANSACTION_CATEGORIES[item.category as keyof typeof TRANSACTION_CATEGORIES]?.label || item.category,
    value: item.amount,
    percentage: item.percentage,
  })) || [];

  const downloadCSV = () => {
    if (!summary?.transactions) return;

    const headers = ["Date", "Type", "Category", "Amount", "Notes"];
    const rows = summary.transactions.map((t) => [
      t.date,
      t.type,
      TRANSACTION_CATEGORIES[t.category]?.label || t.category,
      t.amount,
      t.notes || "",
    ]);

    const csvContent = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finance-report-${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPDF = () => {
    // For a real implementation, you'd use a library like jsPDF
    // For now, we'll just print the page
    window.print();
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Year-End Reports</h1>
            <p className="text-muted-foreground">
              Comprehensive financial analysis for {selectedYear}
            </p>
          </div>
          <div className="flex gap-2">
            <Select
              value={selectedYear.toString()}
              onValueChange={(value) => setSelectedYear(parseInt(value))}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Export
                  <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={downloadCSV}>
                  <FileText className="mr-2 h-4 w-4" />
                  Download CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={downloadPDF}>
                  <FileText className="mr-2 h-4 w-4" />
                  Print / PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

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
                title="Total Income"
                value={formatCurrency(summary?.totalIncome || 0)}
                icon={<TrendingUp className="h-5 w-5" />}
                variant="income"
              />
              <SummaryCard
                title="Total Expenses"
                value={formatCurrency(summary?.totalExpenses || 0)}
                icon={<TrendingDown className="h-5 w-5" />}
                variant="expense"
              />
              <SummaryCard
                title="Net Savings"
                value={formatCurrency(summary?.netSavings || 0)}
                icon={<PiggyBank className="h-5 w-5" />}
                variant="savings"
              />
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-muted-foreground">Transactions</p>
                      <p className="text-2xl font-bold">{summary?.transactions?.length || 0}</p>
                    </div>
                    <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Insights */}
        {!isLoading && summary && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardContent className="flex items-center gap-4 p-6">
                <div className="rounded-lg bg-warning/10 p-3 text-warning">
                  <Trophy className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Highest Spending Category
                  </p>
                  <p className="text-xl font-bold">
                    {TRANSACTION_CATEGORIES[summary.topCategory as keyof typeof TRANSACTION_CATEGORIES]?.label || summary.topCategory || "N/A"}
                  </p>
                  {summary.topCategoryAmount > 0 && (
                    <p className="text-sm text-muted-foreground">
                      {formatCurrency(summary.topCategoryAmount)} spent
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-6">
                <div className="rounded-lg bg-expense/10 p-3 text-expense">
                  <Calendar className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Highest Expense Month
                  </p>
                  <p className="text-xl font-bold">
                    {summary.highestMonthAmount > 0 ? MONTH_NAMES[summary.highestExpenseMonth] : "N/A"}
                  </p>
                  {summary.highestMonthAmount > 0 && (
                    <p className="text-sm text-muted-foreground">
                      {formatCurrency(summary.highestMonthAmount)} spent
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Monthly Income vs Expense */}
          <Card>
            <CardHeader>
              <CardTitle>Monthly Income vs Expenses</CardTitle>
              <CardDescription>Compare your income and expenses month by month</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-64" />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis
                        tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                        className="text-xs"
                      />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="rounded-lg border bg-background p-3 shadow-lg">
                                <p className="font-medium">{label}</p>
                                {payload.map((entry, index) => (
                                  <p key={index} className="text-sm" style={{ color: entry.color }}>
                                    {entry.name}: {formatCurrency(entry.value as number)}
                                  </p>
                                ))}
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend />
                      <Bar dataKey="income" fill="hsl(var(--income))" name="Income" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expenses" fill="hsl(var(--expense))" name="Expenses" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Category Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Category-wise Expenses</CardTitle>
              <CardDescription>How your expenses are distributed across categories</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="mx-auto h-64 w-64 rounded-full" />
              ) : categoryData.length === 0 ? (
                <div className="flex h-64 items-center justify-center">
                  <p className="text-sm text-muted-foreground">No expense data for {selectedYear}</p>
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {categoryData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="rounded-lg border bg-background p-3 shadow-lg">
                                <p className="font-medium">{data.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  {formatCurrency(data.value)} ({data.percentage.toFixed(1)}%)
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend
                        formatter={(value) => (
                          <span className="text-sm text-foreground">{value}</span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
