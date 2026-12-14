import { useEffect, useState } from "react";
import { KbdBadge } from "./KbdBadge";

interface ShortcutRecorderProps {
  value: string;
  onChange: (shortcut: string) => void;
}

const MODIFIER_KEYS = new Set(["Control", "Alt", "Shift", "Meta"]);

function normalizeKey(key: string): string | null {
  if (MODIFIER_KEYS.has(key)) return null;
  if (key === " ") return "Space";
  if (key.length === 1) return key.toUpperCase();
  if (/^F([1-9]|1[0-2])$/.test(key)) return key;
  if (key === "PrintScreen") return "PrintScreen";
  if (key === "Insert" || key === "Delete" || key === "Home" || key === "End") {
    return key;
  }
  return null;
}

export function ShortcutRecorder({ value, onChange }: ShortcutRecorderProps) {
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (!recording) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (event.key === "Escape") {
        setRecording(false);
        return;
      }

      const mainKey = normalizeKey(event.key);
      if (!mainKey) return;

      const modifiers: string[] = [];
      if (event.ctrlKey) modifiers.push("Ctrl");
      if (event.altKey) modifiers.push("Alt");
      if (event.shiftKey) modifiers.push("Shift");
      if (event.metaKey) modifiers.push("Super");

      const isFunctionKey = /^F([1-9]|1[0-2])$/.test(mainKey);
      if (modifiers.length === 0 && !isFunctionKey && mainKey !== "PrintScreen") {
        return;
      }

      onChange([...modifiers, mainKey].join("+"));
      setRecording(false);
    };

    const handleBlur = () => setRecording(false);

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("blur", handleBlur);
    };
  }, [recording, onChange]);

  if (recording) {
    return (
      <button
        type="button"
        onClick={() => setRecording(false)}
        className="inline-flex h-7 items-center gap-1.5 rounded-[7px] border border-accent bg-accent/8 px-2.5 text-[12px] font-medium text-accent ring-2 ring-accent/20 transition"
      >
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
        Press keys…
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setRecording(true)}
      title="Click to record a new shortcut"
      className="rounded-[8px] p-0.5 transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/35"
    >
      <KbdBadge shortcut={value} />
    </button>
  );
}
