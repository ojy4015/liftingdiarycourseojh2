"use client";

import { useSyncExternalStore } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // The saved theme is only known in the browser, so nothing is selected until
  // hydration has finished. This avoids a server/client mismatch.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <ToggleGroup
      aria-label="Theme"
      variant="outline"
      spacing={0}
      value={hydrated && theme ? [theme] : []}
      onValueChange={([next]) => {
        // Pressing the active option gives an empty value; keep the theme.
        if (next) setTheme(next);
      }}
    >
      <ToggleGroupItem value="light">
        <SunIcon />
        Light
      </ToggleGroupItem>
      <ToggleGroupItem value="dark">
        <MoonIcon />
        Dark
      </ToggleGroupItem>
      <ToggleGroupItem value="system">
        <MonitorIcon />
        System
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
