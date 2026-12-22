import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getExercises } from "@/data/exercises";
import { getWorkoutWithExercises } from "@/data/workouts";

import { EditWorkoutForm } from "./edit-workout-form";
import { LogExercises } from "./log-exercises";

async function EditWorkoutContent({
  params,
}: {
  params: Promise<{ workoutId: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { workoutId } = await params;
  const id = Number(workoutId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [workout, exercises] = await Promise.all([
    getWorkoutWithExercises(id),
    getExercises(),
  ]);
  if (!workout) notFound();

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Edit workout</CardTitle>
          <CardDescription>Update this workout session.</CardDescription>
        </CardHeader>
        <CardContent>
          <EditWorkoutForm
            workoutId={workout.id}
            initialName={workout.name}
            initialStartedAt={workout.startedAt}
          />
        </CardContent>
      </Card>
      <LogExercises
        workoutId={workout.id}
        workoutExercises={workout.workoutExercises}
        exercises={exercises}
      />
    </>
  );
}

export default function EditWorkoutPage({
  params,
}: PageProps<"/dashboard/workout/[workoutId]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-6">
      <Suspense fallback={null}>
        <EditWorkoutContent params={params} />
      </Suspense>
    </main>
  );
}
