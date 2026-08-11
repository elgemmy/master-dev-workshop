import calendar from "@/fixtures/calendar.json";
import gmail from "@/fixtures/gmail.json";
import slack from "@/fixtures/slack.json";
import taskData from "@/fixtures/tasks.json";
import type { CalendarEvent, Message, Task } from "./types";

export const fixtureTasks = taskData.tasks as Task[];
export const calendarEvents = calendar.events as CalendarEvent[];

export const messages: Message[] = [
  ...slack.messages.map((message) => ({
    id: message.id,
    source: "slack" as const,
    author: message.author,
    text: message.text,
    needsResponse: message.needsResponse,
    url: message.url,
  })),
  ...gmail.messages.map((message) => ({
    id: message.id,
    source: "gmail" as const,
    author: message.from.split(" <")[0],
    subject: message.subject,
    text: message.preview,
    needsResponse: message.needsResponse,
    url: message.url,
  })),
];
