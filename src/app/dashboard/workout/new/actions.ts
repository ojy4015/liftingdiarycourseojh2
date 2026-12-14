"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createWorkout } from "@/data/workouts";

const createWorkoutSchema = z.object({
  name: z.string().trim().max(255).nullable(),
  startedAt: z.coerce.date(),
});

export type CreateWorkoutInput = z.infer<typeof createWorkoutSchema>;

export async function createWorkoutAction(input: CreateWorkoutInput) {
  const parsed = createWorkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error) };
  }

  const workout = await createWorkout({
    name: parsed.data.name || null,
    startedAt: parsed.data.startedAt,
  });
  revalidatePath("/dashboard");
  return { success: true as const, workoutId: workout.id };
}
