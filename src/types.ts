export type Priority = "P1" | "P2" | "P3";

export type Task = {
  id: string;
  title: string;
  priority: Priority;
  minutes: number;
  done: boolean;
  order: number;
};

export type Note = {
  id: string;
  title: string;
  content: string;
};
