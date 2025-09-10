import { type NextRequest, NextResponse } from "next/server"
import db from "@/lib/database"
import { wsManager } from "@/lib/websocket"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(params.id)

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    return NextResponse.json(project)
  } catch (error) {
    console.error("Error fetching project:", error)
    return NextResponse.json({ error: "Failed to fetch project" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { name, description, metadata } = await request.json()
    const now = new Date().toISOString()

    const stmt = db.prepare(`
      UPDATE projects 
      SET name = ?, description = ?, metadata = ?, updated_at = ?
      WHERE id = ?
    `)

    const result = stmt.run(name, description, JSON.stringify(metadata || {}), now, params.id)

    if (result.changes === 0) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(params.id)

    wsManager.broadcast({
      type: "project_updated",
      data: project,
      projectId: params.id,
    })

    return NextResponse.json(project)
  } catch (error) {
    console.error("Error updating project:", error)
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const stmt = db.prepare("DELETE FROM projects WHERE id = ?")
    const result = stmt.run(params.id)

    if (result.changes === 0) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    wsManager.broadcast({
      type: "project_updated",
      data: { id: params.id, deleted: true },
      projectId: params.id,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting project:", error)
    return NextResponse.json({ error: "Failed to delete project" }, { status: 500 })
  }
}
