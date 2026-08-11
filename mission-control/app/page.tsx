"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { calendarEvents, fixtureTasks, messages } from "@/lib/fixtures";
import type { Source, Task, TaskStatus } from "@/lib/types";

const columns: { id: TaskStatus; label: string }[] = [
  { id: "urgent", label: "Urgent" },
  { id: "todo", label: "To do" },
  { id: "blocked", label: "Blocked" },
  { id: "backlog", label: "Backlog" },
  { id: "done", label: "Done" },
];

const sources: { id: Source | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "slack", label: "Slack" },
  { id: "gmail", label: "Gmail" },
  { id: "calendar", label: "Calendar" },
  { id: "manual", label: "Manual" },
];

const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Chicago",
});

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Chicago",
});

function SourcePill({ source }: { source: Source }) {
  return <span className={`source source-${source}`}>{source}</span>;
}

function TaskCard({ task, onOpen }: { task: Task; onOpen: () => void }) {
  return (
    <button className="task-card" type="button" onClick={onOpen}>
      <span className="task-card-top">
        <SourcePill source={task.source} />
        <span className="task-person">{task.person}</span>
      </span>
      <strong>{task.title}</strong>
      <span className="task-due">{shortDate.format(new Date(task.dueAt))}</span>
    </button>
  );
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(fixtureTasks);
  const [source, setSource] = useState<Source | "all">("all");
  const [selected, setSelected] = useState<Task | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [busy, setBusy] = useState<"refresh" | "reset" | "create" | "status" | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/tasks")
      .then(async (response) => {
        if (!response.ok) throw new Error("load failed");
        return response.json() as Promise<{ tasks: Task[] }>;
      })
      .then((data) => { if (active) setTasks(data.tasks); })
      .catch(() => { if (active) setNotice("Using the original demo data for now."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setSelected(null);
      setShowCreate(false);
      setShowReset(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  async function syncFixtures(action: "refresh" | "reset") {
    setBusy(action);
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!response.ok) throw new Error("sync failed");
      const data = await response.json() as { tasks: Task[] };
      setTasks(data.tasks);
      setSelected(null);
      setShowReset(false);
      setNotice(action === "refresh" ? "Fixture data refreshed. Your changes are safe." : "Demo data restored.");
    } catch {
      setNotice("That update did not save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function changeStatus(status: TaskStatus) {
    if (!selected) return;
    setBusy("status");
    try {
      const response = await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: selected.id, status }),
      });
      if (!response.ok) throw new Error("status failed");
      const data = await response.json() as { task: Task };
      setTasks((current) => current.map((task) => task.id === data.task.id ? data.task : task));
      setSelected(data.task);
      setNotice("Task moved.");
    } catch {
      setNotice("That status did not save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const localDue = String(values.get("dueAt") ?? "");
    setBusy("create");
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: values.get("title"),
          description: values.get("description"),
          person: values.get("person"),
          status: values.get("status"),
          dueAt: `${localDue}:00-05:00`,
        }),
      });
      if (!response.ok) throw new Error("create failed");
      const data = await response.json() as { task: Task };
      setTasks((current) => [...current, data.task]);
      setShowCreate(false);
      setNotice("Manual task created.");
      form.reset();
    } catch {
      setNotice("That task did not save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const visibleTasks = useMemo(
    () => tasks.filter((task) => source === "all" || task.source === source),
    [source, tasks],
  );
  const urgent = tasks.filter((task) => task.status === "urgent").slice(0, 3);
  const waiting = tasks.filter((task) => task.waitingOn);
  const deadlines = tasks
    .filter((task) => task.status !== "done")
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .slice(0, 4);
  const needingResponse = messages.filter((message) => message.needsResponse);

  return (
    <main>
      <header className="topbar shell">
        <a className="brand" href="#overview" aria-label="Mission Control home">
          <span aria-hidden="true">M</span>
          Mission Control
        </a>
        <div className="header-actions">
          <button className="quiet-button" type="button" disabled={Boolean(busy)} onClick={() => syncFixtures("refresh")}>{busy === "refresh" ? "Refreshing…" : "Refresh"}</button>
          <button className="quiet-button reset-button" type="button" disabled={Boolean(busy)} onClick={() => setShowReset(true)}>Reset</button>
          <button className="primary-button" type="button" onClick={() => setShowCreate(true)}>
            <span aria-hidden="true">＋</span> New task
          </button>
        </div>
      </header>

      <div className="shell page-flow">
        <section className="hero" id="overview">
          <div>
            <p className="eyebrow">Tuesday · August 11</p>
            <h1>Good morning, Avery.</h1>
            <p className="hero-copy">Three priorities before your first review. Keep the day light and moving.</p>
          </div>
          <div className="day-orbit" aria-label="3 urgent tasks and 4 meetings today">
            <span className="orbit-number">3</span>
            <span>urgent</span>
            <i aria-hidden="true" />
          </div>
        </section>

        <section className="overview-grid" aria-labelledby="day-heading">
          <h2 className="section-heading" id="day-heading">Today</h2>

          <article className="panel priorities-panel">
            <div className="panel-heading">
              <h3>Top priorities</h3>
              <span className="count-badge">{urgent.length}</span>
            </div>
            <ol className="priority-list">
              {urgent.map((task, index) => (
                <li key={task.id}>
                  <button type="button" onClick={() => setSelected(task)}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <strong>{task.title}</strong>
                    <time>{time.format(new Date(task.dueAt))}</time>
                  </button>
                </li>
              ))}
            </ol>
          </article>

          <article className="panel schedule-panel">
            <div className="panel-heading">
              <h3>Schedule</h3>
              <span className="count-badge">{calendarEvents.filter((event) => event.startsAt.startsWith("2026-08-11")).length}</span>
            </div>
            <div className="schedule-list">
              {calendarEvents.filter((event) => event.startsAt.startsWith("2026-08-11")).map((event) => (
                <div className="schedule-row" key={event.id}>
                  <time>{time.format(new Date(event.startsAt))}</time>
                  <span className="schedule-rule" aria-hidden="true" />
                  <div><strong>{event.title}</strong><span>{event.location}</span></div>
                </div>
              ))}
            </div>
          </article>

          <article className="panel responses-panel">
            <div className="panel-heading">
              <h3>Needs a response</h3>
              <span className="count-badge">{needingResponse.length}</span>
            </div>
            <div className="response-stack">
              {needingResponse.slice(0, 4).map((message) => (
                <a href={message.url} key={message.id} target="_blank" rel="noreferrer">
                  <span className={`avatar avatar-${message.source}`}>{message.author.charAt(0)}</span>
                  <span><strong>{message.author}</strong><small>{message.subject ?? message.text}</small></span>
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </article>

          <article className="panel waiting-panel">
            <div className="panel-heading"><h3>Waiting on</h3><span className="count-badge">{waiting.length}</span></div>
            <div className="compact-list">
              {waiting.map((task) => (
                <button type="button" onClick={() => setSelected(task)} key={task.id}>
                  <span className="waiting-dot" aria-hidden="true" />
                  <span><strong>{task.waitingOn}</strong><small>{task.title}</small></span>
                </button>
              ))}
            </div>
          </article>

          <article className="panel deadlines-panel">
            <div className="panel-heading"><h3>Deadlines</h3><span className="count-badge">{deadlines.length}</span></div>
            <div className="deadline-list">
              {deadlines.map((task) => (
                <button type="button" onClick={() => setSelected(task)} key={task.id}>
                  <time>{time.format(new Date(task.dueAt))}</time>
                  <span>{task.title}</span>
                </button>
              ))}
            </div>
          </article>
        </section>

        <section className="board-section" aria-labelledby="board-heading">
          <div className="section-title-row">
            <h2 id="board-heading">Task board</h2>
            <div className="filters" role="group" aria-label="Filter tasks by source">
              {sources.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={source === item.id ? "active" : ""}
                  aria-pressed={source === item.id}
                  onClick={() => setSource(item.id)}
                >{item.label}</button>
              ))}
            </div>
          </div>
          <div className="task-board">
            {columns.map((column) => {
              const columnTasks = visibleTasks.filter((task) => task.status === column.id);
              return (
                <section className={`task-column column-${column.id}`} key={column.id} aria-labelledby={`column-${column.id}`}>
                  <div className="column-heading"><h3 id={`column-${column.id}`}>{column.label}</h3><span>{columnTasks.length}</span></div>
                  <div className="column-tasks">
                    {columnTasks.map((task) => <TaskCard key={task.id} task={task} onOpen={() => setSelected(task)} />)}
                    {columnTasks.length === 0 && <p className="empty-column">Nothing here</p>}
                  </div>
                </section>
              );
            })}
          </div>
        </section>
      </div>

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setSelected(null)}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="task-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" type="button" aria-label="Close task details" autoFocus onClick={() => setSelected(null)}>×</button>
            <SourcePill source={selected.source} />
            <h2 id="task-title">{selected.title}</h2>
            <p>{selected.description}</p>
            <dl>
              <div><dt>Owner</dt><dd>{selected.person}</dd></div>
              <div><dt>Due</dt><dd>{shortDate.format(new Date(selected.dueAt))}</dd></div>
              {selected.waitingOn && <div><dt>Waiting on</dt><dd>{selected.waitingOn}</dd></div>}
            </dl>
            <label htmlFor="task-status">Status</label>
            <select id="task-status" value={selected.status} disabled={busy === "status"} onChange={(event) => changeStatus(event.target.value as TaskStatus)}>
              {columns.map((column) => <option value={column.id} key={column.id}>{column.label}</option>)}
            </select>
          </section>
        </div>
      )}

      {showCreate && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowCreate(false)}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="create-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" type="button" aria-label="Close new task form" autoFocus onClick={() => setShowCreate(false)}>×</button>
            <span className="source source-manual">manual</span>
            <h2 id="create-title">Create a task</h2>
            <form className="task-form" onSubmit={submitTask}>
              <label htmlFor="new-title">Title<input id="new-title" name="title" required placeholder="What needs doing?" /></label>
              <label htmlFor="new-description">Description<textarea id="new-description" name="description" rows={3} placeholder="Add useful context" /></label>
              <label htmlFor="new-person">Owner<input id="new-person" name="person" placeholder="You" /></label>
              <div className="form-row"><label htmlFor="new-status">Status<select id="new-status" name="status" defaultValue="todo">{columns.map((column) => <option value={column.id} key={column.id}>{column.label}</option>)}</select></label><label htmlFor="new-due">Due<input id="new-due" name="dueAt" type="datetime-local" required /></label></div>
              <button className="primary-button" type="submit" disabled={busy === "create"}>{busy === "create" ? "Creating…" : "Create task"}</button>
            </form>
          </section>
        </div>
      )}

      {showReset && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowReset(false)}>
          <section className="modal reset-modal" role="alertdialog" aria-modal="true" aria-labelledby="reset-title" aria-describedby="reset-copy" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" type="button" aria-label="Close reset confirmation" autoFocus onClick={() => setShowReset(false)}>×</button>
            <span className="reset-shape" aria-hidden="true">↺</span>
            <h2 id="reset-title">Reset the demo?</h2>
            <p id="reset-copy">This restores the original fictional tasks and removes manual tasks.</p>
            <div className="modal-actions"><button className="quiet-button" type="button" onClick={() => setShowReset(false)}>Cancel</button><button className="danger-button" type="button" disabled={busy === "reset"} onClick={() => syncFixtures("reset")}>{busy === "reset" ? "Resetting…" : "Reset demo"}</button></div>
          </section>
        </div>
      )}

      <div className={`status-toast ${notice ? "visible" : ""}`} role="status" aria-live="polite">{notice}</div>
    </main>
  );
}
