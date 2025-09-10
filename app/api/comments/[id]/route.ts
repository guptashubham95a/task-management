import { type NextRequest, NextResponse } from "next/server"
import db from "@/lib/database"
import { wsManager } from "@/lib/websocket"

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { content } = await request.json()

    if (!content) {
      return NextResponse.json({ error: "Content is required" }, { status: 400 })
    }

    const stmt = db.prepare("UPDATE comments SET content = ? WHERE id = ?")
    const result = stmt.run(content, params.id)

    if (result.changes === 0) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 })
    }

    const comment = db.prepare("SELECT * FROM comments WHERE id = ?").get(params.id)

    // Get task to find project_id
    const task = db.prepare("SELECT project_id FROM tasks WHERE id = ?").get((comment as any).task_id)

    wsManager.broadcast({
      type: "comment_updated",
      data: comment,
      projectId: (task as any)?.project_id,
      taskId: (comment as any).task_id,
    })

    return NextResponse.json(comment)
  } catch (error) {
    console.error("Error updating comment:", error)
    return NextResponse.json({ error: "Failed to update comment" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const comment = db.prepare("SELECT * FROM comments WHERE id = ?").get(params.id)

    if (!comment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 })
    }

    const stmt = db.prepare("DELETE FROM comments WHERE id = ?")
    stmt.run(params.id)

    // Get task to find project_id
    const task = db.prepare("SELECT project_id FROM tasks WHERE id = ?").get((comment as any).task_id)

    wsManager.broadcast({
      type: "comment_deleted",
      data: { id: params.id },
      projectId: (task as any)?.project_id,
      taskId: (comment as any).task_id,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting comment:", error)
    return NextResponse.json({ error: "Failed to delete comment" }, { status: 500 })
  }
}
