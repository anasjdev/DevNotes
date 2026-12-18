import type { Priority, Task } from "./types";

export function parseTaskInput(raw: string): Pick<Task, "title" | "priority" | "minutes"> {
  let text = raw.trim();
  let priority: Priority = "P3";
  let minutes = 0;

  const priorityMatch = text.match(/(?:^|\s)#(p[123])(?:\s|$)/i);
  if (priorityMatch) {
    priority = priorityMatch[1].toUpperCase() as Priority;
    text = text.replace(priorityMatch[0], " ").trim();
  }

  const timeMatch = text.match(/(?:^|\s)@(?:(\d+(?:\.\d+)?)h|(\d+)m)(?:\s|$)/i);
  if (timeMatch) {
    minutes = timeMatch[1] ? Math.round(Number(timeMatch[1]) * 60) : Number(timeMatch[2]);
    text = text.replace(timeMatch[0], " ").trim();
  }

  return { title: text.replace(/\s+/g, " "), priority, minutes };
}

export function formatMinutes(total: number): string {
  if (!total) return "0m";
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (!hours) return `${minutes}m`;
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
}

export function sortTasks(tasks: Task[]): Task[] {
  const priorityRank: Record<Priority, number> = { P1: 0, P2: 1, P3: 2 };
  return [...tasks].sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      priorityRank[a.priority] - priorityRank[b.priority] ||
      a.order - b.order,
  );
}
