import { Plus, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLayout } from "@/components/layout/AppLayout";
import { SavingsGoalCard } from "@/components/savings/SavingsGoalCard";
import { SavingsGoalModal } from "@/components/savings/SavingsGoalModal";
import { useSavingsGoals } from "@/hooks/useSavingsGoals";

export default function SavingsGoals() {
  const { data: goals, isLoading } = useSavingsGoals();

  const activeGoals = goals?.filter((g) => !g.is_completed) || [];
  const completedGoals = goals?.filter((g) => g.is_completed) || [];

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Savings Goals</h1>
            <p className="text-muted-foreground">
              Track your progress towards financial goals
            </p>
          </div>
          <SavingsGoalModal
            trigger={
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Goal
              </Button>
            }
          />
        </div>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-lg" />
            ))}
          </div>
        ) : !goals?.length ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Target className="h-16 w-16 text-muted-foreground/50" />
            <h2 className="mt-4 text-xl font-semibold">No Savings Goals Yet</h2>
            <p className="mt-2 max-w-md text-muted-foreground">
              Start tracking your financial goals by creating your first savings goal.
              Whether it's an emergency fund, vacation, or new gadget!
            </p>
            <SavingsGoalModal
              trigger={
                <Button className="mt-6">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Goal
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* Active Goals */}
            {activeGoals.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Active Goals ({activeGoals.length})</h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {activeGoals.map((goal) => (
                    <SavingsGoalCard key={goal.id} goal={goal} />
                  ))}
                </div>
              </div>
            )}

            {/* Completed Goals */}
            {completedGoals.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-success">
                  Completed Goals ({completedGoals.length}) 🎉
                </h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {completedGoals.map((goal) => (
                    <SavingsGoalCard key={goal.id} goal={goal} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
