import { type NextRequest, NextResponse } from "next/server"
import db from "@/lib/database"
import { v4 as uuidv4 } from "uuid"
import { wsManager } from "@/lib/websocket"

export async function GET() {
  try {
    const projects = db.prepare("SELECT * FROM projects ORDER BY created_at DESC").all()
    return NextResponse.json(projects)
  } catch (error) {
    console.error("Error fetching projects:", error)
    return NextResponse.json({ error: "Failed to fetch projects" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, description, metadata } = await request.json()

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const id = uuidv4()
    const now = new Date().toISOString()

    const stmt = db.prepare(`
      INSERT INTO projects (id, name, description, metadata, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `)

    stmt.run(id, name, description, JSON.stringify(metadata || {}), now, now)

    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(id)

    wsManager.broadcast({
      type: "project_updated",
      data: project,
    })

    return NextResponse.json(project)
  } catch (error) {
    console.error("Error creating project:", error)
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 })
  }
}
