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
import { getWorkoutById } from "@/data/workouts";

import { EditWorkoutForm } from "./edit-workout-form";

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

  const workout = await getWorkoutById(id);
  if (!workout) notFound();

  return (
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
