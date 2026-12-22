"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { WorkoutWithExercises } from "@/data/workouts";

import {
  addExerciseAction,
  addSetAction,
  deleteSetAction,
  removeExerciseAction,
  updateSetAction,
} from "./actions";

type ActionResult =
  | { success: true }
  | {
      success: false;
      error: { formErrors: string[]; fieldErrors: Record<string, string[] | undefined> };
    };

function firstError(result: ActionResult, fallback: string) {
  if (result.success) return null;
  const field = Object.values(result.error.fieldErrors).find((m) => m?.length);
  return result.error.formErrors[0] ?? field?.[0] ?? fallback;
}

function parseSet(weight: string, reps: string) {
  return {
    weight: weight.trim() === "" ? null : Number(weight),
    reps: Number(reps),
  };
}

type LogExercisesProps = {
  workoutId: number;
  workoutExercises: WorkoutWithExercises["workoutExercises"];
  exercises: { id: number; name: string }[];
};

export function LogExercises({
  workoutId,
  workoutExercises,
  exercises,
}: LogExercisesProps) {
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onAddExercise(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const name = newName.trim();
    if (!name && !exerciseId) {
      setError("Choose an exercise or enter a new name.");
      return;
    }
    startTransition(async () => {
      const result = await addExerciseAction(
        name
          ? { workoutId, newExerciseName: name }
          : { workoutId, exerciseId: Number(exerciseId) },
      );
      const message = firstError(result, "Could not add exercise.");
      if (message) {
        setError(message);
        return;
      }
      setNewName("");
      setExerciseId(null);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Add exercise</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onAddExercise} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>From your exercises</Label>
              <Select
                items={exercises.map((ex) => ({
                  value: String(ex.id),
                  label: ex.name,
                }))}
                value={exerciseId}
                onValueChange={(v) => setExerciseId(v as string | null)}
                disabled={exercises.length === 0}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select an exercise" />
                </SelectTrigger>
                <SelectContent>
                  {exercises.map((ex) => (
                    <SelectItem key={ex.id} value={String(ex.id)}>
                      {ex.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-exercise">Or create a new one</Label>
              <Input
                id="new-exercise"
                placeholder="e.g. Incline Bench Press"
                maxLength={255}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div>
              <Button type="submit" disabled={pending}>
                {pending ? "Adding..." : "Add exercise"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {workoutExercises.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No exercises logged yet.
        </p>
      ) : (
        workoutExercises.map((we) => (
          <ExerciseSets key={we.id} workoutId={workoutId} workoutExercise={we} />
        ))
      )}
    </div>
  );
}

function ExerciseSets({
  workoutId,
  workoutExercise,
}: {
  workoutId: number;
  workoutExercise: WorkoutWithExercises["workoutExercises"][number];
}) {
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editWeight, setEditWeight] = useState("");
  const [editReps, setEditReps] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>, fallback: string, onOk?: () => void) {
    setError(null);
    startTransition(async () => {
      const message = firstError(await action(), fallback);
      if (message) {
        setError(message);
        return;
      }
      onOk?.();
    });
  }

  function onAddSet(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    run(
      () =>
        addSetAction({
          workoutId,
          workoutExerciseId: workoutExercise.id,
          ...parseSet(weight, reps),
        }),
      "Could not add set.",
      () => setReps(""),
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{workoutExercise.exercise.name}</CardTitle>
        <CardAction>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Remove exercise"
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  removeExerciseAction({
                    workoutId,
                    workoutExerciseId: workoutExercise.id,
                  }),
                "Could not remove exercise.",
              )
            }
          >
            <Trash2 />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {workoutExercise.sets.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Set</TableHead>
                <TableHead>Weight (kg)</TableHead>
                <TableHead>Reps</TableHead>
                <TableHead className="text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {workoutExercise.sets.map((set) =>
                editingId === set.id ? (
                  <TableRow key={set.id}>
                    <TableCell>{set.setNumber}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.25"
                        min="0"
                        placeholder="BW"
                        aria-label="Weight"
                        value={editWeight}
                        onChange={(e) => setEditWeight(e.target.value)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="1"
                        aria-label="Reps"
                        value={editReps}
                        onChange={(e) => setEditReps(e.target.value)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Save set"
                        disabled={pending}
                        onClick={() =>
                          run(
                            () =>
                              updateSetAction({
                                workoutId,
                                setId: set.id,
                                ...parseSet(editWeight, editReps),
                              }),
                            "Could not update set.",
                            () => setEditingId(null),
                          )
                        }
                      >
                        <Check />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Cancel edit"
                        onClick={() => setEditingId(null)}
                      >
                        <X />
                      </Button>
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow key={set.id}>
                    <TableCell>{set.setNumber}</TableCell>
                    <TableCell>{set.weight ?? "BW"}</TableCell>
                    <TableCell>{set.reps}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Edit set"
                        onClick={() => {
                          setEditingId(set.id);
                          setEditWeight(set.weight ?? "");
                          setEditReps(String(set.reps));
                        }}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Delete set"
                        disabled={pending}
                        onClick={() =>
                          run(
                            () => deleteSetAction({ workoutId, setId: set.id }),
                            "Could not delete set.",
                          )
                        }
                      >
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                ),
              )}
            </TableBody>
          </Table>
        )}

        <form onSubmit={onAddSet} className="flex items-end gap-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`weight-${workoutExercise.id}`}>Weight (kg)</Label>
            <Input
              id={`weight-${workoutExercise.id}`}
              type="number"
              step="0.25"
              min="0"
              placeholder="BW"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`reps-${workoutExercise.id}`}>Reps</Label>
            <Input
              id={`reps-${workoutExercise.id}`}
              type="number"
              min="1"
              required
              value={reps}
              onChange={(e) => setReps(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={pending}>
            Add set
          </Button>
        </form>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
