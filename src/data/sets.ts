import { auth } from "@clerk/nextjs/server";
import { and, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { sets, workoutExercises, workouts } from "@/db/schema";

type SetData = { weight: number | null; reps: number };

async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

async function ownsSet(setId: number, userId: string) {
  const [row] = await db
    .select({ id: sets.id })
    .from(sets)
    .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .where(and(eq(sets.id, setId), eq(workouts.userId, userId)));
  return Boolean(row);
}

export async function addSet(workoutExerciseId: number, data: SetData) {
  const userId = await requireUserId();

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
  if (!owned) return null;

  const [{ maxSet }] = await db
    .select({ maxSet: max(sets.setNumber) })
    .from(sets)
    .where(eq(sets.workoutExerciseId, workoutExerciseId));

  const [set] = await db
    .insert(sets)
    .values({
      workoutExerciseId,
      setNumber: (maxSet ?? 0) + 1,
      weight: data.weight === null ? null : data.weight.toFixed(2),
      reps: data.reps,
    })
    .returning();
  return set;
}

export async function updateSet(setId: number, data: SetData) {
  const userId = await requireUserId();
  if (!(await ownsSet(setId, userId))) return null;

  const [set] = await db
    .update(sets)
    .set({
      weight: data.weight === null ? null : data.weight.toFixed(2),
      reps: data.reps,
    })
    .where(eq(sets.id, setId))
    .returning();
  return set ?? null;
}

export async function deleteSet(setId: number) {
  const userId = await requireUserId();
  if (!(await ownsSet(setId, userId))) return false;

  await db.delete(sets).where(eq(sets.id, setId));
  return true;
}
