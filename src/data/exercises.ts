import { auth } from "@clerk/nextjs/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { exercises } from "@/db/schema";

export async function getExercises() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  return db
    .select({ id: exercises.id, name: exercises.name })
    .from(exercises)
    .where(eq(exercises.userId, userId))
    .orderBy(asc(exercises.name));
}

export async function getOrCreateExercise(name: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await db
    .insert(exercises)
    .values({ userId, name })
    .onConflictDoNothing({ target: [exercises.userId, exercises.name] });

  const [exercise] = await db
    .select()
    .from(exercises)
    .where(and(eq(exercises.userId, userId), eq(exercises.name, name)));
  return exercise;
}
