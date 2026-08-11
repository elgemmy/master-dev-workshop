import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    status: text("status").notNull(),
    source: text("source").notNull(),
    person: text("person").notNull().default("You"),
    dueAt: text("due_at").notNull(),
    sourceId: text("source_id").notNull(),
    waitingOn: text("waiting_on"),
    url: text("url").notNull().default("#"),
    isManual: integer("is_manual", { mode: "boolean" }).notNull().default(false),
  },
  (table) => [index("tasks_status_source_idx").on(table.status, table.source)],
);
