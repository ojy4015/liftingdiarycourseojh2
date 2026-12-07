'use client';

import { useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';

function localToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hrefFor(date: string) {
  const tz = new Date(`${date}T00:00:00`).getTimezoneOffset();
  return `/dashboard?date=${date}&tz=${tz}`;
}

export function DatePicker({ date, hasDate }: { date: string; hasDate: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // No date in the URL: default to the user's *local* current date.
  useEffect(() => {
    if (!hasDate) router.replace(hrefFor(localToday()));
  }, [hasDate, router]);

  return (
    <div className="flex items-center gap-3">
      <label htmlFor="workout-date" className="text-sm font-medium">
        Date
      </label>
      <input
        id="workout-date"
        type="date"
        value={date}
        onChange={(e) => {
          const next = e.target.value;
          if (!next) return;
          startTransition(() => router.push(hrefFor(next)));
        }}
        className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {isPending && <span className="text-sm text-muted-foreground">Loading…</span>}
    </div>
  );
}
