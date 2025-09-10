# Real-Time Task Management System

A collaborative task management application built with Next.js and WebSockets, supporting real-time synchronization across multiple clients without managed database services.

## Setup Instructions

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
git clone <repository-url>
cd task-management
npm install
npm run dev
```

The application will be available at `http://localhost:3000`

## Architecture Decisions

### Technology Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript
- **Backend**: Next.js API Routes with custom HTTP server
- **Database**: SQLite with better-sqlite3
- **Real-time**: Custom WebSocket implementation
- **UI**: shadcn/ui components, Tailwind CSS

### System Architecture

Monolithic architecture with custom HTTP server wrapping Next.js to enable WebSocket support. SQLite provides zero-configuration database with proper foreign key relationships for data integrity. Custom WebSocket server manages client connections and project subscriptions for efficient real-time updates.

## How You Handle Sync

### WebSocket Implementation

Custom WebSocket server maintains client connections and project subscriptions. Clients join specific projects, and server broadcasts updates only to relevant subscribers for efficiency.

### Message Flow

1. Client performs action (create/update/delete)
2. API route processes request and updates database
3. Database transaction commits successfully
4. WebSocket manager broadcasts update to relevant clients
5. Connected clients receive and apply updates to their UI

### Conflict Resolution

Last-write-wins strategy for concurrent edits. Database timestamps track recent updates, and clients receive notifications about changes made by other users.

## How You'd Scale the System Over Time

### Current Limitations

- Single SQLite database limits horizontal scaling
- In-memory WebSocket connection tracking
- No authentication system

### Scaling Strategy

**Phase 1: Database Migration**

- Migrate to PostgreSQL for better concurrent performance
- Implement Redis for WebSocket connection state
- Add database connection pooling

**Phase 2: Horizontal Scaling**

- Redis pub/sub for cross-server WebSocket broadcasting
- Load balancer with sticky sessions
- Separate API and WebSocket servers

**Phase 3: Microservices**

- Split into Project, Task, Comment, and Notification services
- Event-driven architecture with message queues
- Dedicated real-time service

## Any Tradeoffs You Made

### SQLite vs PostgreSQL

Chose SQLite for simplicity and zero-configuration. Trade-off: Limited concurrent writes and no replication.

### Custom WebSocket vs Socket.io

Custom implementation provides full control over message format. Trade-off: More development effort than established libraries.

### Monolithic vs Microservices

Monolithic approach enables faster development and simpler deployment. Trade-off: Harder to scale components independently.

### Real-time Strategy

WebSocket over Server-Sent Events enables bidirectional communication. Trade-off: More complex connection management.

## Technology Choices and Justifications

### Next.js 15 with App Router

Provides server-side rendering, API routes, and modern React features. Enables full-stack development in single framework.

### TypeScript

Ensures type safety across frontend and backend. Reduces runtime errors and improves developer experience.

### SQLite with better-sqlite3

Synchronous API provides better performance than async alternatives. Perfect for development and small-scale deployments.

### Custom WebSocket Server

Integrates directly with Next.js without external dependencies. Provides precise control over connection management and message broadcasting.

### shadcn/ui Components

Pre-built, accessible components reduce development time while maintaining design consistency and customization flexibility.

## Data Flow and Synchronization Strategy

### Database Schema

```sql
Projects (id, name, description, metadata, created_at, updated_at)
Tasks (id, project_id, title, status, priority, description, dependencies, created_at, updated_at)
Comments (id, task_id, content, author, timestamp)
```

### Synchronization Approach

- RESTful API endpoints handle CRUD operations
- WebSocket broadcasts triggered after successful database writes
- Project-based message filtering reduces unnecessary network traffic
- Differential updates send only changed data, not entire objects
- Database foreign key constraints ensure data integrity
- Optimistic UI updates with server confirmation
