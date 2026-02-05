import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface SavingsGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSavingsGoalInput {
  name: string;
  target_amount: number;
  current_amount?: number;
  target_date: string;
}

export interface UpdateSavingsGoalInput extends Partial<CreateSavingsGoalInput> {
  id: string;
  is_completed?: boolean;
}

export function useSavingsGoals() {
  return useQuery({
    queryKey: ["savings-goals"],
    queryFn: async (): Promise<SavingsGoal[]> => {
      const { data, error } = await supabase
        .from("savings_goals")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as SavingsGoal[];
    },
  });
}

export function useCreateSavingsGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateSavingsGoalInput) => {
      const { data, error } = await supabase
        .from("savings_goals")
        .insert([input])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["savings-goals"] });
      toast({ title: "Savings goal created successfully" });
    },
    onError: (error) => {
      toast({
        title: "Failed to create savings goal",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateSavingsGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...input }: UpdateSavingsGoalInput) => {
      const updateData: Record<string, unknown> = { ...input };
      
      // Check if goal is being completed
      if (input.is_completed) {
        updateData.completed_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from("savings_goals")
        .update(updateData)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["savings-goals"] });
      if (data.is_completed) {
        toast({ title: "🎉 Congratulations! Goal achieved!" });
      } else {
        toast({ title: "Savings goal updated successfully" });
      }
    },
    onError: (error) => {
      toast({
        title: "Failed to update savings goal",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useDeleteSavingsGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("savings_goals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["savings-goals"] });
      toast({ title: "Savings goal deleted successfully" });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete savings goal",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
