import { useState, useEffect } from "react";
import { MoreHorizontal, Pencil, Trash2, Check, Target, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  SavingsGoal,
  useUpdateSavingsGoal,
  useDeleteSavingsGoal,
} from "@/hooks/useSavingsGoals";
import { SavingsGoalModal } from "./SavingsGoalModal";
import { formatCurrency, formatDate } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SavingsGoalCardProps {
  goal: SavingsGoal;
}

export function SavingsGoalCard({ goal }: SavingsGoalCardProps) {
  const updateMutation = useUpdateSavingsGoal();
  const deleteMutation = useDeleteSavingsGoal();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const progress = Math.min((goal.current_amount / goal.target_amount) * 100, 100);
  const remaining = Math.max(goal.target_amount - goal.current_amount, 0);
  const isCompleted = goal.is_completed || progress >= 100;
  const daysUntilTarget = Math.ceil(
    (new Date(goal.target_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  useEffect(() => {
    if (isCompleted && !goal.is_completed) {
      // Goal just completed - mark it and show animation
      updateMutation.mutate({ id: goal.id, is_completed: true });
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    }
  }, [isCompleted, goal.is_completed, goal.id, updateMutation]);

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(goal.id);
    setDeleteDialogOpen(false);
  };

  return (
    <>
      <Card
        className={cn(
          "relative overflow-hidden transition-all hover:shadow-md",
          isCompleted && "border-success/50 bg-success/5"
        )}
      >
        {/* Confetti Animation */}
        {showConfetti && (
          <div className="pointer-events-none absolute inset-0 z-10">
            {[...Array(20)].map((_, i) => (
              <div
                key={i}
                className="absolute h-3 w-3 animate-confetti rounded-full"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  backgroundColor: ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"][
                    Math.floor(Math.random() * 5)
                  ],
                  animationDelay: `${Math.random() * 0.5}s`,
                }}
              />
            ))}
          </div>
        )}

        {isCompleted && (
          <div className="absolute right-4 top-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-success text-success-foreground">
              <Check className="h-5 w-5" />
            </div>
          </div>
        )}

        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg">{goal.name}</CardTitle>
              <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Target: {formatDate(goal.target_date)}</span>
              </div>
            </div>
            {!isCompleted && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <SavingsGoalModal
                    goal={goal}
                    trigger={
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                    }
                  />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{formatCurrency(goal.current_amount)}</span>
              <span className="text-muted-foreground">of {formatCurrency(goal.target_amount)}</span>
            </div>
            <Progress
              value={progress}
              className={cn(
                "h-3",
                isCompleted ? "[&>div]:bg-success" : "[&>div]:bg-savings"
              )}
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{progress.toFixed(1)}% complete</span>
              {!isCompleted && <span>{formatCurrency(remaining)} remaining</span>}
            </div>
          </div>

          {/* Status */}
          <div className="flex items-center gap-2">
            <Target className={cn("h-4 w-4", isCompleted ? "text-success" : "text-savings")} />
            {isCompleted ? (
              <span className="text-sm font-medium text-success">Goal Achieved! 🎉</span>
            ) : daysUntilTarget > 0 ? (
              <span className="text-sm text-muted-foreground">
                {daysUntilTarget} days remaining
              </span>
            ) : (
              <span className="text-sm text-warning">Target date passed</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Savings Goal</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{goal.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
