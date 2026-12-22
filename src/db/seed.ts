import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { exercises, sets, workoutExercises, workouts } from './schema';

const db = drizzle({ client: neon(process.env.DATABASE_URL!) });
const userId = 'user_3N2qS4JbC6L1QhqpwIElHsMldTy';

async function main() {
  const ex = await db
    .insert(exercises)
    .values(
      ['Bench Press', 'Back Squat', 'Deadlift', 'Overhead Press', 'Pull-up'].map((name) => ({
        userId,
        name,
      })),
    )
    .returning({ id: exercises.id, name: exercises.name });
  const exId = (name: string) => ex.find((e) => e.name === name)!.id;

  const wo = await db
    .insert(workouts)
    .values([
      { userId, name: 'Push Day', startedAt: new Date('2026-12-01T18:00:00'), completedAt: new Date('2026-12-01T19:05:00') },
      { userId, name: 'Leg Day', startedAt: new Date('2026-12-03T07:30:00'), completedAt: new Date('2026-12-03T08:40:00') },
      { userId, name: 'Pull Day', startedAt: new Date('2026-12-04T18:15:00'), completedAt: new Date('2026-12-04T19:10:00') },
    ])
    .returning({ id: workouts.id, name: workouts.name });
  const woId = (name: string) => wo.find((w) => w.name === name)!.id;

  // [workout, exercise, order, weights (null = bodyweight)]
  const plan: [string, string, number, (string | null)[]][] = [
    ['Push Day', 'Bench Press', 1, ['60.00', '70.00', '75.00']],
    ['Push Day', 'Overhead Press', 2, ['40.00', '42.50', '42.50']],
    ['Leg Day', 'Back Squat', 1, ['80.00', '90.00', '100.00', '100.00']],
    ['Leg Day', 'Deadlift', 2, ['120.00', '130.00']],
    ['Pull Day', 'Deadlift', 1, ['100.00', '110.00', '120.00']],
    ['Pull Day', 'Pull-up', 2, [null, null, '10.00']],
  ];

  const we = await db
    .insert(workoutExercises)
    .values(plan.map(([w, e, order]) => ({ workoutId: woId(w), exerciseId: exId(e), order })))
    .returning({ id: workoutExercises.id });

  const setRows = plan.flatMap(([, , , weights], i) =>
    weights.map((weight, j) => ({ workoutExerciseId: we[i].id, setNumber: j + 1, weight, reps: 8 })),
  );
  await db.insert(sets).values(setRows);

  console.log(`Inserted ${ex.length} exercises, ${wo.length} workouts, ${we.length} workout_exercises, ${setRows.length} sets`);
}

main();
