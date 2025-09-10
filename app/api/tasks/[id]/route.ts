import { type NextRequest, NextResponse } from "next/server"
import db from "@/lib/database"
import { wsManager } from "@/lib/websocket"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(params.id)

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    return NextResponse.json(task)
  } catch (error) {
    console.error("Error fetching task:", error)
    return NextResponse.json({ error: "Failed to fetch task" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { title, status, assignedTo, priority, description, tags, customFields, dependencies } = await request.json()
    const now = new Date().toISOString()

    const stmt = db.prepare(`
      UPDATE tasks 
      SET title = ?, status = ?, assigned_to = ?, priority = ?, description = ?, tags = ?, custom_fields = ?, dependencies = ?, updated_at = ?
      WHERE id = ?
    `)

    const result = stmt.run(
      title,
      status,
      JSON.stringify(assignedTo || []),
      priority,
      description,
      JSON.stringify(tags || []),
      JSON.stringify(customFields || {}),
      JSON.stringify(dependencies || []),
      now,
      params.id,
    )

    if (result.changes === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(params.id)

    wsManager.broadcast({
      type: "task_updated",
      data: task,
      projectId: (task as any).project_id,
      taskId: params.id,
    })

    return NextResponse.json(task)
  } catch (error) {
    console.error("Error updating task:", error)
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(params.id)

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    const stmt = db.prepare("DELETE FROM tasks WHERE id = ?")
    stmt.run(params.id)

    wsManager.broadcast({
      type: "task_deleted",
      data: { id: params.id },
      projectId: (task as any).project_id,
      taskId: params.id,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting task:", error)
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 })
  }
}
