"use client"

import { useState } from "react"
import { ProjectList } from "@/components/project-list"
import { TaskBoard } from "@/components/task-board"

interface Project {
  id: string
  name: string
  description: string
  metadata: string
  created_at: string
  updated_at: string
}

export default function Home() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)

  return (
    <main className="container mx-auto px-4 py-8">
      {selectedProject ? (
        <TaskBoard project={selectedProject} onBack={() => setSelectedProject(null)} />
      ) : (
        <ProjectList onSelectProject={setSelectedProject} />
      )}
    </main>
  )
}
