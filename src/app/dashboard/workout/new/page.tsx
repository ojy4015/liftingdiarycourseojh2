import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { NewWorkoutForm } from "./new-workout-form";

async function NewWorkoutContent() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  return (
    <Card>
      <CardHeader>
        <CardTitle>New workout</CardTitle>
        <CardDescription>Log a new workout session.</CardDescription>
      </CardHeader>
      <CardContent>
        <NewWorkoutForm />
      </CardContent>
    </Card>
  );
}

export default function NewWorkoutPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-6">
      <Suspense fallback={null}>
        <NewWorkoutContent />
      </Suspense>
    </main>
  );
}
