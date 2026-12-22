"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { updateWorkout } from "@/data/workouts";
import { getOrCreateExercise } from "@/data/exercises";
import {
  addExerciseToWorkout,
  removeWorkoutExercise,
} from "@/data/workout-exercises";
import { addSet, deleteSet, updateSet } from "@/data/sets";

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

function revalidateWorkout(workoutId: number) {
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/workout/${workoutId}`);
}

function failure(message: string) {
  return {
    success: false as const,
    error: { formErrors: [message], fieldErrors: {} as Record<string, string[]> },
  };
}

const id = z.number().int().positive();
const setValues = {
  weight: z.number().min(0).max(9999.99).nullable(),
  reps: z.number().int().min(1).max(1000),
};

const addExerciseSchema = z
  .object({
    workoutId: id,
    exerciseId: id.optional(),
    newExerciseName: z.string().trim().min(1).max(255).optional(),
  })
  .refine((v) => (v.exerciseId === undefined) !== (v.newExerciseName === undefined), {
    message: "Choose an exercise or enter a new name.",
  });

export type AddExerciseInput = z.infer<typeof addExerciseSchema>;

export async function addExerciseAction(input: AddExerciseInput) {
  const parsed = addExerciseSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error) };
  }
  const { workoutId, newExerciseName } = parsed.data;

  const exerciseId = newExerciseName
    ? (await getOrCreateExercise(newExerciseName)).id
    : parsed.data.exerciseId!;

  const row = await addExerciseToWorkout(workoutId, exerciseId);
  if (!row) return failure("Workout or exercise not found.");

  revalidateWorkout(workoutId);
  return { success: true as const };
}

const removeExerciseSchema = z.object({ workoutId: id, workoutExerciseId: id });

export type RemoveExerciseInput = z.infer<typeof removeExerciseSchema>;

export async function removeExerciseAction(input: RemoveExerciseInput) {
  const parsed = removeExerciseSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error) };
  }
  const ok = await removeWorkoutExercise(parsed.data.workoutExerciseId);
  if (!ok) return failure("Exercise not found.");

  revalidateWorkout(parsed.data.workoutId);
  return { success: true as const };
}

const addSetSchema = z.object({ workoutId: id, workoutExerciseId: id, ...setValues });

export type AddSetInput = z.infer<typeof addSetSchema>;

export async function addSetAction(input: AddSetInput) {
  const parsed = addSetSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error) };
  }
  const { workoutId, workoutExerciseId, weight, reps } = parsed.data;
  const set = await addSet(workoutExerciseId, { weight, reps });
  if (!set) return failure("Exercise not found.");

  revalidateWorkout(workoutId);
  return { success: true as const };
}

const updateSetSchema = z.object({ workoutId: id, setId: id, ...setValues });

export type UpdateSetInput = z.infer<typeof updateSetSchema>;

export async function updateSetAction(input: UpdateSetInput) {
  const parsed = updateSetSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error) };
  }
  const { workoutId, setId, weight, reps } = parsed.data;
  const set = await updateSet(setId, { weight, reps });
  if (!set) return failure("Set not found.");

  revalidateWorkout(workoutId);
  return { success: true as const };
}

const deleteSetSchema = z.object({ workoutId: id, setId: id });

export type DeleteSetInput = z.infer<typeof deleteSetSchema>;

export async function deleteSetAction(input: DeleteSetInput) {
  const parsed = deleteSetSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error) };
  }
  const ok = await deleteSet(parsed.data.setId);
  if (!ok) return failure("Set not found.");

  revalidateWorkout(parsed.data.workoutId);
  return { success: true as const };
}
