"use client";

import { startTransition, useOptimistic, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function DashboardClient({ date }: { date: Date }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Show the clicked day immediately while the server fetches its workouts.
  const [selected, setSelected] = useOptimistic(date);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button variant="outline" className="w-[220px] justify-start" />}
      >
        <CalendarIcon />
        {format(selected, "do MMM yyyy")}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          required
          selected={selected}
          defaultMonth={selected}
          onSelect={(d) => {
            setOpen(false);
            startTransition(() => {
              setSelected(d);
              router.push(`/dashboard?date=${format(d, "yyyy-MM-dd")}`, {
                scroll: false,
              });
            });
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
