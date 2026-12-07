import { Suspense } from 'react';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { getWorkoutsForDay, type DayWorkout } from '@/data/workouts';
import { DatePicker } from './date-picker';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function DashboardPage(props: PageProps<'/dashboard'>) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Dashboard</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <DashboardContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<'/dashboard'>['searchParams'];
}) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const params = await searchParams;
  const rawDate = typeof params.date === 'string' ? params.date : undefined;
  const rawTz = typeof params.tz === 'string' ? Number(params.tz) : 0;

  const hasDate = !!rawDate && DATE_RE.test(rawDate) && !Number.isNaN(Date.parse(rawDate));
  const date = hasDate ? rawDate! : new Date().toISOString().slice(0, 10);
  // tz = JS getTimezoneOffset() in minutes (UTC - local); clamp to a sane range.
  const tz = Number.isFinite(rawTz) && Math.abs(rawTz) <= 14 * 60 ? rawTz : 0;

  // Local midnight of `date` expressed in UTC.
  const dayStart = new Date(Date.parse(`${date}T00:00:00Z`) + tz * 60_000);
  const workouts = await getWorkoutsForDay(userId, dayStart);

  return (
    <div className="space-y-6">
      <DatePicker date={date} hasDate={hasDate} />
      <WorkoutList workouts={workouts} tz={tz} />
    </div>
  );
}

function formatTime(d: Date, tz: number) {
  // Shift to the user's local time, then format as UTC.
  return new Date(d.getTime() - tz * 60_000).toISOString().slice(11, 16);
}

function WorkoutList({ workouts, tz }: { workouts: DayWorkout[]; tz: number }) {
  if (workouts.length === 0) {
    return <p className="text-muted-foreground">No workouts logged for this date.</p>;
  }

  return (
    <ul className="space-y-4">
      {workouts.map((w) => (
        <li key={w.id} className="rounded-lg border p-4">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 className="font-medium">{w.name ?? 'Workout'}</h2>
            <span className="text-sm text-muted-foreground">
              {formatTime(w.startedAt, tz)}
              {w.completedAt ? ` – ${formatTime(w.completedAt, tz)}` : ' (in progress)'}
            </span>
          </div>
          {w.workoutExercises.length === 0 ? (
            <p className="text-sm text-muted-foreground">No exercises.</p>
          ) : (
            <ul className="space-y-2">
              {w.workoutExercises.map((we) => (
                <li key={we.id} className="text-sm">
                  <span className="font-medium">{we.exercise.name}</span>
                  <span className="text-muted-foreground">
                    {' — '}
                    {we.sets.length} {we.sets.length === 1 ? 'set' : 'sets'}
                    {we.sets.length > 0 &&
                      `: ${we.sets.map((s) => (s.weight ? `${Number(s.weight)}kg` : 'BW')).join(', ')}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
