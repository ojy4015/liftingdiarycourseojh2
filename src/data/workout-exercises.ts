import { auth } from "@clerk/nextjs/server";
import { and, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { exercises, workoutExercises, workouts } from "@/db/schema";

export async function addExerciseToWorkout(
  workoutId: number,
  exerciseId: number,
) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [workout] = await db
    .select({ id: workouts.id })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)));
  if (!workout) return null;

  const [exercise] = await db
    .select({ id: exercises.id })
    .from(exercises)
    .where(and(eq(exercises.id, exerciseId), eq(exercises.userId, userId)));
  if (!exercise) return null;

  const [{ maxOrder }] = await db
    .select({ maxOrder: max(workoutExercises.order) })
    .from(workoutExercises)
    .where(eq(workoutExercises.workoutId, workoutId));

  const [row] = await db
    .insert(workoutExercises)
    .values({ workoutId, exerciseId, order: (maxOrder ?? 0) + 1 })
    .returning();
  return row;
}

export async function removeWorkoutExercise(workoutExerciseId: number) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [owned] = await db
    .select({ id: workoutExercises.id })
    .from(workoutExercises)
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .where(
      and(
        eq(workoutExercises.id, workoutExerciseId),
        eq(workouts.userId, userId),
      ),
    );
  if (!owned) return false;

  await db
    .delete(workoutExercises)
    .where(eq(workoutExercises.id, workoutExerciseId));
  return true;
}
