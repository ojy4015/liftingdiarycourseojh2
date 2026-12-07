import 'server-only';
import { db } from '@/db';
/**
 * Workouts for `userId` whose start time falls on the calendar day
 * [dayStart, dayStart + 24h). `dayStart` must already be adjusted for the
 * user's timezone.
 */
export async function getWorkoutsForDay(userId: string, dayStart: Date) {
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  return db.query.workouts.findMany({
    where: {
      userId,
      startedAt: { gte: dayStart, lt: dayEnd },
    },
    orderBy: { startedAt: 'asc' },
    with: {
      workoutExercises: {
        orderBy: { order: 'asc' },
        with: {
          exercise: true,
          sets: { orderBy: { setNumber: 'asc' } },
        },
      },
    },
  });
}

export type DayWorkout = Awaited<ReturnType<typeof getWorkoutsForDay>>[number];
