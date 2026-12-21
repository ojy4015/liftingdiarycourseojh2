import { Suspense } from "react";
import { format, isValid, parse } from "date-fns";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getWorkoutsForDate } from "@/data/workouts";

import { DashboardClient } from "./dashboard-client";

function parseDateParam(value: string | string[] | undefined) {
  if (typeof value === "string") {
    const parsed = parse(value, "yyyy-MM-dd", new Date());
    if (isValid(parsed)) return parsed;
  }
  return new Date();
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { date: dateParam } = await searchParams;
  // Mark as request-time before reading the current time (cacheComponents).
  await connection();
  const date = parseDateParam(dateParam);
  const workouts = await getWorkoutsForDate(date);

  return (
    <div className="flex flex-col gap-6">
      <DashboardClient date={date} />

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">
          Workouts for {format(date, "do MMM yyyy")}
        </h2>

        {workouts.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No workouts logged for this date.
            </CardContent>
          </Card>
        ) : (
          workouts.map((workout) => (
            <Link
              key={workout.id}
              href={`/dashboard/workout/${workout.id}`}
              className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader>
                  <CardTitle>{workout.name ?? "Untitled workout"}</CardTitle>
                  <CardDescription>
                    {workout.workoutExercises.length} exercises
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="divide-y">
                    {workout.workoutExercises.map((we) => (
                      <li
                        key={we.id}
                        className="flex justify-between gap-4 py-2 text-sm"
                      >
                        <span className="font-medium">{we.exercise.name}</span>
                        <span className="text-right text-muted-foreground">
                          {we.sets.length} sets
                          {we.sets.length > 0 &&
                            ` · ${we.sets
                              .map((s) => (s.weight ? `${Number(s.weight)}kg` : "BW"))
                              .join(", ")}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </section>
    </div>
  );
}

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <Link href="/dashboard/workout/new" className={buttonVariants()}>
          <PlusIcon />
          Log New Workout
        </Link>
      </div>

      <Suspense fallback={null}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
