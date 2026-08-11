import taskData from "@/fixtures/tasks.json";
import type { Task, TaskStatus } from "@/lib/types";

type TaskRow = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  source: Task["source"];
  person: string;
  due_at: string;
  source_id: string;
  waiting_on: string | null;
  url: string;
  is_manual: number;
};

const statuses: TaskStatus[] = ["urgent", "todo", "blocked", "backlog", "done"];

function binding() {
  const runtime = globalThis as typeof globalThis & { __missionControlDb?: D1Database };
  if (!runtime.__missionControlDb) throw new Error("Mission Control storage is unavailable.");
  return runtime.__missionControlDb;
}

function fromRow(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    source: row.source,
    person: row.person,
    dueAt: row.due_at,
    sourceId: row.source_id,
    waitingOn: row.waiting_on ?? undefined,
    url: row.url,
    isManual: Boolean(row.is_manual),
  };
}

export function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && statuses.includes(value as TaskStatus);
}

export async function ensureTaskStorage() {
  const db = binding();
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL,
      source TEXT NOT NULL,
      person TEXT NOT NULL DEFAULT 'You',
      due_at TEXT NOT NULL,
      source_id TEXT NOT NULL,
      waiting_on TEXT,
      url TEXT NOT NULL DEFAULT '#',
      is_manual INTEGER NOT NULL DEFAULT 0
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS tasks_status_source_idx ON tasks (status, source)"),
  ]);
}

function fixtureStatement(task: Task) {
  return binding().prepare(`INSERT INTO tasks
    (id, title, description, status, source, person, due_at, source_id, waiting_on, url, is_manual)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      description = excluded.description,
      source = excluded.source,
      person = excluded.person,
      due_at = excluded.due_at,
      source_id = excluded.source_id,
      waiting_on = excluded.waiting_on,
      url = excluded.url
    WHERE tasks.is_manual = 0`)
    .bind(task.id, task.title, task.description, task.status, task.source, task.person, task.dueAt, task.sourceId, task.waitingOn ?? null, task.url);
}

export async function refreshFixtureTasks() {
  const db = binding();
  await db.batch((taskData.tasks as Task[]).map(fixtureStatement));
  return listTasks();
}

export async function resetTasks() {
  const db = binding();
  await db.prepare("DELETE FROM tasks").run();
  await db.batch((taskData.tasks as Task[]).map(fixtureStatement));
  return listTasks();
}

export async function initializeTasks() {
  await ensureTaskStorage();
  const count = await binding().prepare("SELECT COUNT(*) AS count FROM tasks").first<{ count: number }>();
  if (!count?.count) await refreshFixtureTasks();
}

export async function listTasks() {
  const result = await binding().prepare("SELECT * FROM tasks ORDER BY due_at ASC, id ASC").all<TaskRow>();
  return result.results.map(fromRow);
}

export async function createTask(input: { title: string; description: string; status: TaskStatus; person: string; dueAt: string }) {
  const id = `manual-${crypto.randomUUID()}`;
  await binding().prepare(`INSERT INTO tasks
    (id, title, description, status, source, person, due_at, source_id, waiting_on, url, is_manual)
    VALUES (?, ?, ?, ?, 'manual', ?, ?, ?, NULL, '#', 1)`)
    .bind(id, input.title, input.description, input.status, input.person, input.dueAt, id)
    .run();
  const row = await binding().prepare("SELECT * FROM tasks WHERE id = ?").bind(id).first<TaskRow>();
  if (!row) throw new Error("The task could not be created.");
  return fromRow(row);
}

export async function updateTaskStatus(id: string, status: TaskStatus) {
  await binding().prepare("UPDATE tasks SET status = ? WHERE id = ?").bind(status, id).run();
  const row = await binding().prepare("SELECT * FROM tasks WHERE id = ?").bind(id).first<TaskRow>();
  if (!row) return null;
  return fromRow(row);
}
