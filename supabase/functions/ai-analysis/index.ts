import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Transaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
  notes: string | null;
  is_anomaly: boolean;
  anomaly_reason: string | null;
}

interface MonthlySummary {
  month: number;
  year: number;
  total: number;
  byCategory: Record<string, number>;
}

// Calculate moving average
function calculateMovingAverage(data: number[], window: number): number {
  if (data.length === 0) return 0;
  if (data.length < window) {
    return data.reduce((sum, val) => sum + val, 0) / data.length;
  }
  const slice = data.slice(-window);
  return slice.reduce((sum, val) => sum + val, 0) / window;
}

// Linear regression for prediction
function linearRegressionPredict(data: number[]): number {
  if (data.length < 3) return calculateMovingAverage(data, 3);
  
  const n = data.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  
  data.forEach((y, x) => {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
  });
  
  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) return calculateMovingAverage(data, 3);
  
  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  
  // Predict next value (x = n)
  const prediction = slope * n + intercept;
  
  // Blend with moving average for stability (60% regression, 40% MA)
  const ma = calculateMovingAverage(data, 3);
  const blended = prediction * 0.6 + ma * 0.4;
  
  // Ensure non-negative
  return Math.max(0, blended);
}

// Detect anomalies using standard deviation
function detectAnomalies(
  transactions: Transaction[],
  categoryStats: Record<string, { mean: number; stdDev: number }>
): { id: string; reason: string }[] {
  const anomalies: { id: string; reason: string }[] = [];
  const threshold = 2; // 2 standard deviations
  
  transactions.forEach((t) => {
    if (t.type !== 'expense') return;
    
    const stats = categoryStats[t.category];
    if (!stats || stats.stdDev === 0) return;
    
    const zScore = (t.amount - stats.mean) / stats.stdDev;
    
    if (zScore > threshold) {
      const percentageAbove = ((t.amount - stats.mean) / stats.mean * 100).toFixed(0);
      anomalies.push({
        id: t.id,
        reason: `This ${t.category} expense is ${percentageAbove}% higher than your average of ₹${stats.mean.toFixed(0)}`
      });
    }
  });
  
  return anomalies;
}

// Calculate category statistics
function calculateCategoryStats(transactions: Transaction[]): Record<string, { mean: number; stdDev: number }> {
  const categoryData: Record<string, number[]> = {};
  
  transactions.forEach((t) => {
    if (t.type !== 'expense') return;
    if (!categoryData[t.category]) {
      categoryData[t.category] = [];
    }
    categoryData[t.category].push(t.amount);
  });
  
  const stats: Record<string, { mean: number; stdDev: number }> = {};
  
  Object.entries(categoryData).forEach(([category, amounts]) => {
    if (amounts.length < 3) return; // Need at least 3 data points
    
    const mean = amounts.reduce((sum, val) => sum + val, 0) / amounts.length;
    const variance = amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length;
    const stdDev = Math.sqrt(variance);
    
    stats[category] = { mean, stdDev };
  });
  
  return stats;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all transactions from the last 12 months
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    
    const { data: transactions, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', twelveMonthsAgo.toISOString().split('T')[0])
      .order('date', { ascending: true });

    if (error) {
      console.error('Error fetching transactions:', error);
      throw error;
    }

    console.log(`Processing ${transactions?.length || 0} transactions`);

    if (!transactions || transactions.length === 0) {
      return new Response(JSON.stringify({
        prediction: {
          nextMonthTotal: 0,
          byCategory: {},
          confidence: 'low',
          monthlyTrend: []
        },
        anomalies: [],
        stats: {
          averageMonthlyExpense: 0,
          totalAnalyzed: 0
        }
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Group transactions by month
    const monthlyData: Map<string, MonthlySummary> = new Map();
    
    transactions.forEach((t: Transaction) => {
      if (t.type !== 'expense') return;
      
      const date = new Date(t.date);
      const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
      
      if (!monthlyData.has(key)) {
        monthlyData.set(key, {
          month: date.getMonth() + 1,
          year: date.getFullYear(),
          total: 0,
          byCategory: {}
        });
      }
      
      const summary = monthlyData.get(key)!;
      summary.total += t.amount;
      summary.byCategory[t.category] = (summary.byCategory[t.category] || 0) + t.amount;
    });

    // Convert to array and sort by date
    const sortedMonthly = Array.from(monthlyData.values()).sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.month - b.month;
    });

    // Calculate predictions
    const monthlyTotals = sortedMonthly.map(m => m.total);
    const predictedTotal = linearRegressionPredict(monthlyTotals);

    // Predict by category
    const allCategories = new Set<string>();
    sortedMonthly.forEach(m => Object.keys(m.byCategory).forEach(c => allCategories.add(c)));
    
    const predictedByCategory: Record<string, number> = {};
    allCategories.forEach(category => {
      const categoryTotals = sortedMonthly.map(m => m.byCategory[category] || 0);
      predictedByCategory[category] = linearRegressionPredict(categoryTotals);
    });

    // Calculate category statistics for anomaly detection
    const categoryStats = calculateCategoryStats(transactions as Transaction[]);

    // Detect anomalies in recent transactions (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentTransactions = transactions.filter((t: Transaction) => 
      new Date(t.date) >= thirtyDaysAgo
    );

    const detectedAnomalies = detectAnomalies(recentTransactions as Transaction[], categoryStats);

    // Update anomaly flags in database
    if (detectedAnomalies.length > 0) {
      console.log(`Updating ${detectedAnomalies.length} anomalies`);
      
      for (const anomaly of detectedAnomalies) {
        await supabase
          .from('transactions')
          .update({ 
            is_anomaly: true, 
            anomaly_reason: anomaly.reason 
          })
          .eq('id', anomaly.id);
      }
    }

    // Clear old anomaly flags for transactions that are no longer anomalous
    const anomalyIds = detectedAnomalies.map(a => a.id);
    const recentIds = recentTransactions.map((t: Transaction) => t.id);
    const nonAnomalyIds = recentIds.filter((id: string) => !anomalyIds.includes(id));
    
    if (nonAnomalyIds.length > 0) {
      await supabase
        .from('transactions')
        .update({ is_anomaly: false, anomaly_reason: null })
        .in('id', nonAnomalyIds);
    }

    // Calculate confidence level
    let confidence: 'low' | 'medium' | 'high' = 'low';
    if (monthlyTotals.length >= 6) confidence = 'medium';
    if (monthlyTotals.length >= 10) confidence = 'high';

    const averageMonthlyExpense = monthlyTotals.length > 0
      ? monthlyTotals.reduce((a, b) => a + b, 0) / monthlyTotals.length
      : 0;

    const response = {
      prediction: {
        nextMonthTotal: Math.round(predictedTotal * 100) / 100,
        byCategory: Object.fromEntries(
          Object.entries(predictedByCategory).map(([k, v]) => [k, Math.round(v * 100) / 100])
        ),
        confidence,
        monthlyTrend: sortedMonthly.map(m => ({
          month: m.month,
          year: m.year,
          total: Math.round(m.total * 100) / 100
        }))
      },
      anomalies: detectedAnomalies.map(a => ({
        transactionId: a.id,
        reason: a.reason
      })),
      stats: {
        averageMonthlyExpense: Math.round(averageMonthlyExpense * 100) / 100,
        totalAnalyzed: transactions.length,
        monthsOfData: monthlyTotals.length
      }
    };

    console.log('AI Analysis complete:', JSON.stringify(response, null, 2));

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in AI analysis:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
