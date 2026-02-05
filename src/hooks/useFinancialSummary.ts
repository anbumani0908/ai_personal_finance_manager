import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Transaction } from "./useTransactions";

interface MonthlySummary {
  month: number;
  year: number;
  income: number;
  expenses: number;
  savings: number;
}

interface CategoryBreakdown {
  category: string;
  amount: number;
  percentage: number;
}

export function useCurrentMonthSummary() {
  return useQuery({
    queryKey: ["monthly-summary", "current"],
    queryFn: async () => {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .gte("date", startOfMonth.toISOString().split("T")[0])
        .lte("date", endOfMonth.toISOString().split("T")[0]);

      if (error) throw error;

      const transactions = data as Transaction[];
      const income = transactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0);
      const expenses = transactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

      return {
        income,
        expenses,
        savings: income - expenses,
        balance: income - expenses,
        transactionCount: transactions.length,
      };
    },
  });
}

export function useMonthlyTrends(months = 12) {
  return useQuery({
    queryKey: ["monthly-trends", months],
    queryFn: async (): Promise<MonthlySummary[]> => {
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);

      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .gte("date", startDate.toISOString().split("T")[0])
        .order("date", { ascending: true });

      if (error) throw error;

      const transactions = data as Transaction[];
      const monthlyData: Map<string, MonthlySummary> = new Map();

      // Initialize all months
      for (let i = 0; i < months; i++) {
        const date = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
        const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
        monthlyData.set(key, {
          month: date.getMonth() + 1,
          year: date.getFullYear(),
          income: 0,
          expenses: 0,
          savings: 0,
        });
      }

      // Aggregate transactions
      transactions.forEach((t) => {
        const date = new Date(t.date);
        const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
        const existing = monthlyData.get(key);
        if (existing) {
          if (t.type === "income") {
            existing.income += Number(t.amount);
          } else {
            existing.expenses += Number(t.amount);
          }
          existing.savings = existing.income - existing.expenses;
        }
      });

      return Array.from(monthlyData.values());
    },
  });
}

export function useCategoryBreakdown(type: "expense" | "income" = "expense") {
  return useQuery({
    queryKey: ["category-breakdown", type],
    queryFn: async (): Promise<CategoryBreakdown[]> => {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("type", type)
        .gte("date", startOfMonth.toISOString().split("T")[0])
        .lte("date", endOfMonth.toISOString().split("T")[0]);

      if (error) throw error;

      const transactions = data as Transaction[];
      const categoryTotals: Map<string, number> = new Map();
      let total = 0;

      transactions.forEach((t) => {
        const current = categoryTotals.get(t.category) || 0;
        categoryTotals.set(t.category, current + Number(t.amount));
        total += Number(t.amount);
      });

      return Array.from(categoryTotals.entries())
        .map(([category, amount]) => ({
          category,
          amount,
          percentage: total > 0 ? (amount / total) * 100 : 0,
        }))
        .sort((a, b) => b.amount - a.amount);
    },
  });
}

export function useYearlySummary(year: number) {
  return useQuery({
    queryKey: ["yearly-summary", year],
    queryFn: async () => {
      const startOfYear = new Date(year, 0, 1);
      const endOfYear = new Date(year, 11, 31);

      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .gte("date", startOfYear.toISOString().split("T")[0])
        .lte("date", endOfYear.toISOString().split("T")[0]);

      if (error) throw error;

      const transactions = data as Transaction[];
      
      let totalIncome = 0;
      let totalExpenses = 0;
      const categoryTotals: Map<string, number> = new Map();
      const monthlyExpenses: Map<number, number> = new Map();

      transactions.forEach((t) => {
        if (t.type === "income") {
          totalIncome += Number(t.amount);
        } else {
          totalExpenses += Number(t.amount);
          const current = categoryTotals.get(t.category) || 0;
          categoryTotals.set(t.category, current + Number(t.amount));
          
          const month = new Date(t.date).getMonth();
          const monthTotal = monthlyExpenses.get(month) || 0;
          monthlyExpenses.set(month, monthTotal + Number(t.amount));
        }
      });

      // Find top category and month
      let topCategory = "";
      let topCategoryAmount = 0;
      categoryTotals.forEach((amount, category) => {
        if (amount > topCategoryAmount) {
          topCategoryAmount = amount;
          topCategory = category;
        }
      });

      let highestExpenseMonth = 0;
      let highestMonthAmount = 0;
      monthlyExpenses.forEach((amount, month) => {
        if (amount > highestMonthAmount) {
          highestMonthAmount = amount;
          highestExpenseMonth = month;
        }
      });

      return {
        totalIncome,
        totalExpenses,
        netSavings: totalIncome - totalExpenses,
        topCategory,
        topCategoryAmount,
        highestExpenseMonth,
        highestMonthAmount,
        categoryBreakdown: Array.from(categoryTotals.entries())
          .map(([category, amount]) => ({
            category,
            amount,
            percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
          }))
          .sort((a, b) => b.amount - a.amount),
        transactions,
      };
    },
  });
}

export function useAnomalyTransactions() {
  return useQuery({
    queryKey: ["transactions", "anomalies"],
    queryFn: async (): Promise<Transaction[]> => {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("is_anomaly", true)
        .order("date", { ascending: false });

      if (error) throw error;
      return data as Transaction[];
    },
  });
}
