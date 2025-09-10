import { type NextRequest, NextResponse } from "next/server"
import db from "@/lib/database"
import { v4 as uuidv4 } from "uuid"
import { wsManager } from "@/lib/websocket"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const comments = db.prepare("SELECT * FROM comments WHERE task_id = ? ORDER BY timestamp ASC").all(params.id)
    return NextResponse.json(comments)
  } catch (error) {
    console.error("Error fetching comments:", error)
    return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { content, author } = await request.json()

    if (!content || !author) {
      return NextResponse.json({ error: "Content and author are required" }, { status: 400 })
    }

    const commentId = uuidv4()
    const now = new Date().toISOString()

    const stmt = db.prepare(`
      INSERT INTO comments (id, task_id, content, author, timestamp)
      VALUES (?, ?, ?, ?, ?)
    `)

    stmt.run(commentId, params.id, content, author, now)

    const comment = db.prepare("SELECT * FROM comments WHERE id = ?").get(commentId)

    // Get task to find project_id
    const task = db.prepare("SELECT project_id FROM tasks WHERE id = ?").get(params.id)

    wsManager.broadcast({
      type: "comment_added",
      data: comment,
      projectId: (task as any)?.project_id,
      taskId: params.id,
    })

    return NextResponse.json(comment)
  } catch (error) {
    console.error("Error creating comment:", error)
    return NextResponse.json({ error: "Failed to create comment" }, { status: 500 })
  }
}
