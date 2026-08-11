export type TaskStatus = "urgent" | "todo" | "blocked" | "backlog" | "done";
export type Source = "slack" | "gmail" | "calendar" | "manual";

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  source: Source;
  person: string;
  dueAt: string;
  sourceId: string;
  waitingOn?: string;
  url: string;
  isManual?: boolean;
};

export type Message = {
  id: string;
  source: "slack" | "gmail";
  author: string;
  subject?: string;
  text: string;
  needsResponse: boolean;
  url: string;
};

export type CalendarEvent = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
};
