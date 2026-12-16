"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { updateWorkout } from "@/data/workouts";

const updateWorkoutSchema = z.object({
  workoutId: z.number().int().positive(),
  name: z.string().trim().max(255).nullable(),
  startedAt: z.coerce.date(),
});

export type UpdateWorkoutInput = z.infer<typeof updateWorkoutSchema>;

export async function updateWorkoutAction(input: UpdateWorkoutInput) {
  const parsed = updateWorkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error) };
  }

  const workout = await updateWorkout(parsed.data.workoutId, {
    name: parsed.data.name || null,
    startedAt: parsed.data.startedAt,
  });
  if (!workout) {
    return {
      success: false as const,
      error: { formErrors: ["Workout not found."], fieldErrors: {} },
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/workout/${workout.id}`);
  return { success: true as const, workoutId: workout.id };
}
