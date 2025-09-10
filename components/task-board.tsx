"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Plus, ArrowLeft, MessageSquare, Trash2, Edit } from "lucide-react"
import { useWebSocket } from "@/hooks/use-websocket"

interface Task {
  id: string
  project_id: string
  title: string
  status: string
  assigned_to: string
  priority: string
  description: string
  tags: string
  custom_fields: string
  dependencies: string
  created_at: string
  updated_at: string
}

interface Comment {
  id: string
  task_id: string
  content: string
  author: string
  timestamp: string
}

interface Project {
  id: string
  name: string
  description: string
}

interface TaskBoardProps {
  project: Project
  onBack: () => void
}

const statusColumns = [
  { id: "todo", title: "To Do", color: "bg-gray-100" },
  { id: "in_progress", title: "In Progress", color: "bg-blue-100" },
  { id: "review", title: "Review", color: "bg-yellow-100" },
  { id: "done", title: "Done", color: "bg-green-100" },
]

const priorities = ["low", "medium", "high", "urgent"]

export function TaskBoard({ project, onBack }: TaskBoardProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false)
  const [isEditTaskDialogOpen, setIsEditTaskDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [isCommentsDialogOpen, setIsCommentsDialogOpen] = useState(false)
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "medium",
    status: "todo",
  })
  const [newComment, setNewComment] = useState({ content: "", author: "User" })
  const [editingComment, setEditingComment] = useState<Comment | null>(null)
  const { lastMessage } = useWebSocket(project.id)

  const fetchTasks = async () => {
    try {
      const response = await fetch(`/api/projects/${project.id}/tasks`)
      const data = await response.json()
      setTasks(data)
    } catch (error) {
      console.error("Error fetching tasks:", error)
    }
  }

  const fetchComments = async (taskId: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/comments`)
      const data = await response.json()
      setComments(data)
    } catch (error) {
      console.error("Error fetching comments:", error)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [project.id])

  useEffect(() => {
    if (lastMessage) {
      if (lastMessage.type === "task_created") {
        setTasks((prev) => [lastMessage.data, ...prev])
      } else if (lastMessage.type === "task_updated") {
        setTasks((prev) => prev.map((task) => (task.id === lastMessage.data.id ? lastMessage.data : task)))
      } else if (lastMessage.type === "task_deleted") {
        setTasks((prev) => prev.filter((task) => task.id !== lastMessage.data.id))
      } else if (lastMessage.type === "comment_added" && selectedTask?.id === lastMessage.taskId) {
        setComments((prev) => [...prev, lastMessage.data])
      } else if (lastMessage.type === "comment_updated" && selectedTask?.id === lastMessage.taskId) {
        setComments((prev) => prev.map((comment) => (comment.id === lastMessage.data.id ? lastMessage.data : comment)))
      } else if (lastMessage.type === "comment_deleted" && selectedTask?.id === lastMessage.taskId) {
        setComments((prev) => prev.filter((comment) => comment.id !== lastMessage.data.id))
      }
    }
  }, [lastMessage, selectedTask?.id])

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const response = await fetch(`/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTask),
      })

      if (response.ok) {
        setNewTask({ title: "", description: "", priority: "medium", status: "todo" })
        setIsTaskDialogOpen(false)
      }
    } catch (error) {
      console.error("Error creating task:", error)
    }
  }

  const handleUpdateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      const task = tasks.find((t) => t.id === taskId)
      if (!task) return

      await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...task, status: newStatus }),
      })
    } catch (error) {
      console.error("Error updating task:", error)
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    try {
      await fetch(`/api/tasks/${taskId}`, { method: "DELETE" })
    } catch (error) {
      console.error("Error deleting task:", error)
    }
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTask) return

    try {
      const response = await fetch(`/api/tasks/${selectedTask.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newComment),
      })

      if (response.ok) {
        setNewComment({ content: "", author: "User" })
      }
    } catch (error) {
      console.error("Error adding comment:", error)
    }
  }

  const handleEditTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTask) return

    try {
      const response = await fetch(`/api/tasks/${editingTask.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editingTask.title,
          description: editingTask.description,
          priority: editingTask.priority,
          status: editingTask.status,
          assigned_to: editingTask.assigned_to,
          tags: editingTask.tags,
          custom_fields: editingTask.custom_fields,
          dependencies: editingTask.dependencies,
        }),
      })

      if (response.ok) {
        setIsEditTaskDialogOpen(false)
        setEditingTask(null)
      }
    } catch (error) {
      console.error("Error updating task:", error)
    }
  }

  const handleEditComment = async (commentId: string, newContent: string) => {
    try {
      await fetch(`/api/comments/${commentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newContent }),
      })
      setEditingComment(null)
    } catch (error) {
      console.error("Error updating comment:", error)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Are you sure you want to delete this comment?")) return

    try {
      await fetch(`/api/comments/${commentId}`, { method: "DELETE" })
    } catch (error) {
      console.error("Error deleting comment:", error)
    }
  }

  const openComments = (task: Task) => {
    setSelectedTask(task)
    fetchComments(task.id)
    setIsCommentsDialogOpen(true)
  }

  const openEditTaskDialog = (task: Task, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingTask({ ...task })
    setIsEditTaskDialogOpen(true)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-500"
      case "high":
        return "bg-orange-500"
      case "medium":
        return "bg-yellow-500"
      case "low":
        return "bg-green-500"
      default:
        return "bg-gray-500"
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Projects
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{project.name}</h1>
            <p className="text-muted-foreground">{project.description}</p>
          </div>
        </div>
        <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Task
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Task</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <Input
                placeholder="Task title"
                value={newTask.title}
                onChange={(e) => setNewTask((prev) => ({ ...prev, title: e.target.value }))}
                required
              />
              <Textarea
                placeholder="Task description"
                value={newTask.description}
                onChange={(e) => setNewTask((prev) => ({ ...prev, description: e.target.value }))}
              />
              <Select
                value={newTask.priority}
                onValueChange={(value) => setNewTask((prev) => ({ ...prev, priority: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  {priorities.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {priority.charAt(0).toUpperCase() + priority.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={newTask.status}
                onValueChange={(value) => setNewTask((prev) => ({ ...prev, status: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {statusColumns.map((status) => (
                    <SelectItem key={status.id} value={status.id}>
                      {status.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" className="w-full">
                Create Task
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statusColumns.map((column) => (
          <div key={column.id} className="space-y-4">
            <div className={`p-3 rounded-lg ${column.color}`}>
              <h3 className="font-semibold text-center">{column.title}</h3>
              <p className="text-sm text-center text-muted-foreground">
                {tasks.filter((task) => task.status === column.id).length} tasks
              </p>
            </div>

            <div className="space-y-3">
              {tasks
                .filter((task) => task.status === column.id)
                .map((task) => (
                  <Card key={task.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-sm font-medium">{task.title}</CardTitle>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={(e) => openEditTaskDialog(task, e)}>
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteTask(task.id)
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                      {task.description && <CardDescription className="text-xs">{task.description}</CardDescription>}
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex items-center justify-between">
                        <Badge className={`text-xs ${getPriorityColor(task.priority)} text-white`}>
                          {task.priority}
                        </Badge>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              openComments(task)
                            }}
                          >
                            <MessageSquare className="w-3 h-3" />
                          </Button>
                          <Select value={task.status} onValueChange={(value) => handleUpdateTaskStatus(task.id, value)}>
                            <SelectTrigger className="w-20 h-6 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {statusColumns.map((status) => (
                                <SelectItem key={status.id} value={status.id}>
                                  {status.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={isCommentsDialogOpen} onOpenChange={setIsCommentsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Comments - {selectedTask?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {comments.map((comment) => (
              <div key={comment.id} className="border-l-2 border-blue-500 pl-4">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{comment.author}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(comment.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditingComment(comment)}>
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteComment(comment.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                {editingComment?.id === comment.id ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editingComment.content}
                      onChange={(e) =>
                        setEditingComment((prev) => (prev ? { ...prev, content: e.target.value } : null))
                      }
                      className="text-sm"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleEditComment(comment.id, editingComment.content)}>
                        Save
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEditingComment(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm">{comment.content}</p>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={handleAddComment} className="space-y-3">
            <Input
              placeholder="Your name"
              value={newComment.author}
              onChange={(e) => setNewComment((prev) => ({ ...prev, author: e.target.value }))}
              required
            />
            <Textarea
              placeholder="Add a comment..."
              value={newComment.content}
              onChange={(e) => setNewComment((prev) => ({ ...prev, content: e.target.value }))}
              required
            />
            <Button type="submit" className="w-full">
              Add Comment
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditTaskDialogOpen} onOpenChange={setIsEditTaskDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditTask} className="space-y-4">
            <Input
              placeholder="Task title"
              value={editingTask?.title || ""}
              onChange={(e) => setEditingTask((prev) => (prev ? { ...prev, title: e.target.value } : null))}
              required
            />
            <Textarea
              placeholder="Task description"
              value={editingTask?.description || ""}
              onChange={(e) => setEditingTask((prev) => (prev ? { ...prev, description: e.target.value } : null))}
            />
            <Select
              value={editingTask?.priority || "medium"}
              onValueChange={(value) => setEditingTask((prev) => (prev ? { ...prev, priority: value } : null))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                {priorities.map((priority) => (
                  <SelectItem key={priority} value={priority}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={editingTask?.status || "todo"}
              onValueChange={(value) => setEditingTask((prev) => (prev ? { ...prev, status: value } : null))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {statusColumns.map((status) => (
                  <SelectItem key={status.id} value={status.id}>
                    {status.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="submit" className="w-full">
              Update Task
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
