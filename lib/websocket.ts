import { WebSocketServer } from "ws"

export interface WebSocketMessage {
  type: "project_updated" | "task_updated" | "task_created" | "task_deleted" | "comment_added"
  data: any
  projectId?: string
  taskId?: string
}

class WebSocketManager {
  private wss: WebSocketServer | null = null
  private clients = new Map<any, { projectId?: string }>()

  initialize(server: any) {
    this.wss = new WebSocketServer({ server })

    this.wss.on("connection", (ws, req) => {
      console.log("Client connected")
      this.clients.set(ws, {})

      ws.on("message", (message) => {
        try {
          const data = JSON.parse(message.toString())
          if (data.type === "join_project" && data.projectId) {
            this.clients.set(ws, { projectId: data.projectId })
            console.log(`Client joined project: ${data.projectId}`)
          }
        } catch (error) {
          console.error("Error parsing WebSocket message:", error)
        }
      })

      ws.on("close", () => {
        console.log("Client disconnected")
        this.clients.delete(ws)
      })

      ws.on("error", (error) => {
        console.error("WebSocket error:", error)
        this.clients.delete(ws)
      })
    })
  }

  broadcast(message: WebSocketMessage) {
    if (!this.wss) return

    const messageStr = JSON.stringify(message)

    this.clients.forEach((clientInfo, ws) => {
      if (ws.readyState === 1) {
        // WebSocket.OPEN
        // Send to all clients in the same project or all clients if no project specified
        if (!message.projectId || clientInfo.projectId === message.projectId) {
          ws.send(messageStr)
        }
      }
    })
  }
}

export const wsManager = new WebSocketManager()
