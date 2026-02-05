import { Brain, TrendingUp, AlertTriangle, BarChart3, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLayout } from "@/components/layout/AppLayout";
import { useMonthlyTrends, useAnomalyTransactions } from "@/hooks/useFinancialSummary";
import { formatCurrency, formatDate, MONTH_NAMES, TRANSACTION_CATEGORIES } from "@/lib/constants";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from "recharts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Simple Moving Average calculation
function calculateMovingAverage(data: number[], window: number): number {
  if (data.length < window) return data[data.length - 1] || 0;
  const slice = data.slice(-window);
  return slice.reduce((sum, val) => sum + val, 0) / window;
}

// Linear Regression for prediction
function predictNextMonth(expenses: number[]): number {
  if (expenses.length < 3) return calculateMovingAverage(expenses, 3);
  
  const n = expenses.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  
  expenses.forEach((y, x) => {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
  });
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  // Predict next month (x = n)
  const prediction = slope * n + intercept;
  
  // Blend with moving average for stability
  const ma = calculateMovingAverage(expenses, 3);
  return prediction * 0.6 + ma * 0.4;
}

export default function AIInsights() {
  const { data: trends, isLoading: trendsLoading } = useMonthlyTrends(12);
  const { data: anomalies, isLoading: anomaliesLoading } = useAnomalyTransactions();

  const expenses = trends?.map((t) => t.expenses) || [];
  const predictedExpense = predictNextMonth(expenses);
  
  // Prepare chart data with prediction
  const chartData = trends?.map((t) => ({
    month: MONTH_NAMES[t.month - 1].substring(0, 3),
    expenses: t.expenses,
    income: t.income,
    savings: t.savings,
  })) || [];

  // Add predicted month
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  if (chartData.length > 0) {
    chartData.push({
      month: MONTH_NAMES[nextMonth.getMonth()].substring(0, 3) + " (Pred)",
      expenses: predictedExpense,
      income: 0,
      savings: 0,
    });
  }

  const averageExpense = expenses.length > 0 
    ? expenses.reduce((a, b) => a + b, 0) / expenses.length 
    : 0;

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2">
            <Brain className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">AI Insights</h1>
          </div>
          <p className="mt-2 text-muted-foreground">
            AI-powered analysis of your spending patterns and predictions
          </p>
        </div>

        {/* AI Prediction Card */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="border-primary/20 bg-primary/5 md:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-5 w-5 text-primary" />
                Next Month Prediction
              </CardTitle>
            </CardHeader>
            <CardContent>
              {trendsLoading ? (
                <Skeleton className="h-12 w-32" />
              ) : (
                <>
                  <p className="text-3xl font-bold text-primary">
                    {formatCurrency(predictedExpense)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Predicted expenses for {MONTH_NAMES[nextMonth.getMonth()]}
                  </p>
                  {predictedExpense > averageExpense * 1.1 && (
                    <p className="mt-2 text-sm text-warning">
                      ⚠️ Higher than your average ({formatCurrency(averageExpense)})
                    </p>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <BarChart3 className="h-5 w-5" />
                Spending Trends
              </CardTitle>
              <CardDescription>
                Your expense patterns over the last 12 months with AI prediction
              </CardDescription>
            </CardHeader>
            <CardContent>
              {trendsLoading ? (
                <Skeleton className="h-64" />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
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
                      <ReferenceLine 
                        y={averageExpense} 
                        stroke="hsl(var(--muted-foreground))" 
                        strokeDasharray="5 5"
                        label="Avg"
                      />
                      <Line
                        type="monotone"
                        dataKey="expenses"
                        stroke="hsl(var(--expense))"
                        strokeWidth={2}
                        dot={{ fill: "hsl(var(--expense))" }}
                        name="Expenses"
                      />
                      <Line
                        type="monotone"
                        dataKey="income"
                        stroke="hsl(var(--income))"
                        strokeWidth={2}
                        dot={{ fill: "hsl(var(--income))" }}
                        name="Income"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Anomaly Detection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Anomaly Detection
            </CardTitle>
            <CardDescription>
              Transactions flagged as unusual based on your spending patterns
            </CardDescription>
          </CardHeader>
          <CardContent>
            {anomaliesLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : !anomalies?.length ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <AlertTriangle className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 text-muted-foreground">No anomalies detected</p>
                <p className="text-sm text-muted-foreground">
                  Your spending patterns look normal
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {anomalies.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between rounded-lg border border-warning/30 bg-warning/5 p-4"
                  >
                    <div>
                      <p className="font-medium">
                        {TRANSACTION_CATEGORIES[transaction.category]?.label || transaction.category}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(transaction.date)}
                      </p>
                      <p className="mt-1 text-sm text-warning">
                        {transaction.anomaly_reason || "Unusually high expense detected"}
                      </p>
                    </div>
                    <p className="text-lg font-semibold text-expense">
                      {formatCurrency(transaction.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Methodology */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>How AI Predictions Work</AlertTitle>
          <AlertDescription>
            <p className="mt-2">
              Our AI uses a combination of <strong>Moving Average</strong> and{" "}
              <strong>Linear Regression</strong> algorithms to analyze your spending
              patterns over the past 6-12 months. The prediction blends trend analysis
              with recent averages for accuracy.
            </p>
            <p className="mt-2">
              <strong>Anomaly Detection</strong> identifies transactions that exceed 2x
              your average spending in a category, helping you spot unusual expenses
              quickly.
            </p>
          </AlertDescription>
        </Alert>
      </div>
    </AppLayout>
  );
}
