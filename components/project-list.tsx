"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, FolderOpen, Edit, Trash2 } from "lucide-react"
import { useWebSocket } from "@/hooks/use-websocket"

interface Project {
  id: string
  name: string
  description: string
  metadata: string
  created_at: string
  updated_at: string
}

interface ProjectListProps {
  onSelectProject: (project: Project) => void
}

export function ProjectList({ onSelectProject }: ProjectListProps) {
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [newProject, setNewProject] = useState({ name: "", description: "" })
  const { lastMessage } = useWebSocket()

  const fetchProjects = async () => {
    try {
      const response = await fetch("/api/projects")
      const data = await response.json()
      setProjects(data)
    } catch (error) {
      console.error("Error fetching projects:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchProjects()
  }, [])

  useEffect(() => {
    if (lastMessage?.type === "project_updated") {
      if (lastMessage.data.deleted) {
        setProjects((prev) => prev.filter((p) => p.id !== lastMessage.data.id))
      } else {
        setProjects((prev) => {
          const existing = prev.find((p) => p.id === lastMessage.data.id)
          if (existing) {
            return prev.map((p) => (p.id === lastMessage.data.id ? lastMessage.data : p))
          } else {
            return [lastMessage.data, ...prev]
          }
        })
      }
    }
  }, [lastMessage])

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProject),
      })

      if (response.ok) {
        setNewProject({ name: "", description: "" })
        setIsDialogOpen(false)
      }
    } catch (error) {
      console.error("Error creating project:", error)
    }
  }

  const handleEditProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProject) return

    try {
      const response = await fetch(`/api/projects/${editingProject.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editingProject.name,
          description: editingProject.description,
        }),
      })

      if (response.ok) {
        setIsEditDialogOpen(false)
        setEditingProject(null)
      }
    } catch (error) {
      console.error("Error updating project:", error)
    }
  }

  const handleDeleteProject = async (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm("Are you sure you want to delete this project? This will also delete all tasks and comments.")) {
      return
    }

    try {
      await fetch(`/api/projects/${projectId}`, { method: "DELETE" })
    } catch (error) {
      console.error("Error deleting project:", error)
    }
  }

  const openEditDialog = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingProject({ ...project })
    setIsEditDialogOpen(true)
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading projects...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Projects</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <Input
                placeholder="Project name"
                value={newProject.name}
                onChange={(e) => setNewProject((prev) => ({ ...prev, name: e.target.value }))}
                required
              />
              <Textarea
                placeholder="Project description"
                value={newProject.description}
                onChange={(e) => setNewProject((prev) => ({ ...prev, description: e.target.value }))}
              />
              <Button type="submit" className="w-full">
                Create Project
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <Card
            key={project.id}
            className="cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => onSelectProject(project)}
          >
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-5 h-5" />
                  {project.name}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={(e) => openEditDialog(project, e)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={(e) => handleDeleteProject(project.id, e)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>{project.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Created {new Date(project.created_at).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-12">
          <FolderOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No projects yet</h3>
          <p className="text-muted-foreground mb-4">Create your first project to get started</p>
        </div>
      )}

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditProject} className="space-y-4">
            <Input
              placeholder="Project name"
              value={editingProject?.name || ""}
              onChange={(e) => setEditingProject((prev) => (prev ? { ...prev, name: e.target.value } : null))}
              required
            />
            <Textarea
              placeholder="Project description"
              value={editingProject?.description || ""}
              onChange={(e) => setEditingProject((prev) => (prev ? { ...prev, description: e.target.value } : null))}
            />
            <Button type="submit" className="w-full">
              Update Project
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
