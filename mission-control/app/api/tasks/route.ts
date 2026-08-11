import {
  createTask,
  initializeTasks,
  isTaskStatus,
  listTasks,
  refreshFixtureTasks,
  resetTasks,
  updateTaskStatus,
} from "@/db/tasks";

function errorResponse(error: unknown) {
  console.error("Mission Control task request failed", error);
  return Response.json({ error: "Mission Control could not save that change." }, { status: 500 });
}

export async function GET() {
  try {
    await initializeTasks();
    return Response.json({ tasks: await listTasks() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await initializeTasks();
    const body = await request.json() as Record<string, unknown>;
    if (body.action === "refresh") return Response.json({ tasks: await refreshFixtureTasks() });
    if (body.action === "reset") return Response.json({ tasks: await resetTasks() });

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const person = typeof body.person === "string" ? body.person.trim() : "";
    const dueAt = typeof body.dueAt === "string" ? body.dueAt : "";
    if (!title || !dueAt || !isTaskStatus(body.status)) {
      return Response.json({ error: "Title, due date, and status are required." }, { status: 400 });
    }
    const task = await createTask({ title, description, person: person || "You", dueAt, status: body.status });
    return Response.json({ task }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await initializeTasks();
    const body = await request.json() as Record<string, unknown>;
    if (typeof body.id !== "string" || !isTaskStatus(body.status)) {
      return Response.json({ error: "A valid task and status are required." }, { status: 400 });
    }
    const task = await updateTaskStatus(body.id, body.status);
    if (!task) return Response.json({ error: "Task not found." }, { status: 404 });
    return Response.json({ task });
  } catch (error) {
    return errorResponse(error);
  }
}
