"use client"

import { useEffect, useRef, useState } from "react"
import type { WebSocketMessage } from "@/lib/websocket"

export function useWebSocket(projectId?: string) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null)
  const ws = useRef<WebSocket | null>(null)

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
    const wsUrl = `${protocol}//${window.location.host}`

    ws.current = new WebSocket(wsUrl)

    ws.current.onopen = () => {
      console.log("WebSocket connected")
      setIsConnected(true)

      if (projectId) {
        ws.current?.send(
          JSON.stringify({
            type: "join_project",
            projectId,
          }),
        )
      }
    }

    ws.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data)
        setLastMessage(message)
      } catch (error) {
        console.error("Error parsing WebSocket message:", error)
      }
    }

    ws.current.onclose = () => {
      console.log("WebSocket disconnected")
      setIsConnected(false)
    }

    ws.current.onerror = (error) => {
      console.error("WebSocket error:", error)
      setIsConnected(false)
    }

    return () => {
      ws.current?.close()
    }
  }, [projectId])

  return { isConnected, lastMessage }
}
