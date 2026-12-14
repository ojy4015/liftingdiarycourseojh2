import { auth } from "@clerk/nextjs/server";
import { addDays, startOfDay } from "date-fns";
import { db } from "@/db";
import { workouts } from "@/db/schema";

export async function getWorkoutsForDate(date: Date) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const dayStart = startOfDay(date);
  const dayEnd = addDays(dayStart, 1);

  return db.query.workouts.findMany({
    where: {
      userId,
      startedAt: { gte: dayStart, lt: dayEnd },
    },
    orderBy: { startedAt: "asc" },
    with: {
      workoutExercises: {
        orderBy: { order: "asc" },
        with: {
          exercise: true,
          sets: { orderBy: { setNumber: "asc" } },
        },
      },
    },
  });
}

export type WorkoutForDate = Awaited<
  ReturnType<typeof getWorkoutsForDate>
>[number];

export async function createWorkout(data: {
  name: string | null;
  startedAt: Date;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [workout] = await db
    .insert(workouts)
    .values({ ...data, userId })
    .returning();
  return workout;
}
