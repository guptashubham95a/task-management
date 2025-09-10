import { type NextRequest, NextResponse } from "next/server"
import db from "@/lib/database"
import { v4 as uuidv4 } from "uuid"
import { wsManager } from "@/lib/websocket"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const tasks = db.prepare("SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at DESC").all(params.id)
    return NextResponse.json(tasks)
  } catch (error) {
    console.error("Error fetching tasks:", error)
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { title, status, assignedTo, priority, description, tags, customFields, dependencies } = await request.json()

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }

    const taskId = uuidv4()
    const now = new Date().toISOString()

    const stmt = db.prepare(`
      INSERT INTO tasks (id, project_id, title, status, assigned_to, priority, description, tags, custom_fields, dependencies, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    stmt.run(
      taskId,
      params.id,
      title,
      status || "todo",
      JSON.stringify(assignedTo || []),
      priority || "medium",
      description || "",
      JSON.stringify(tags || []),
      JSON.stringify(customFields || {}),
      JSON.stringify(dependencies || []),
      now,
      now,
    )

    const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId)

    wsManager.broadcast({
      type: "task_created",
      data: task,
      projectId: params.id,
    })

    return NextResponse.json(task)
  } catch (error) {
    console.error("Error creating task:", error)
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 })
  }
}
