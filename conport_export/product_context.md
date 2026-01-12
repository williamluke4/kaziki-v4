# Product Context
## Name
Kaziki

## Description
A task management PWA for manager-led teams, focusing on recurring operational tasks with PIN-based authentication for shared device environments

## Deployment
{'url': 'https://kaziki.app', 'platform': 'Vercel', 'database': 'PostgreSQL on Railway'}

## Tech Stack
{'framework': 'Next.js 14 with App Router', 'database': 'PostgreSQL with Prisma 7 (adapter pattern)', 'ui': 'shadcn/ui with Tailwind CSS', 'authentication': 'PIN-based auth with JWT cookies (bcryptjs for hashing)'}

## Core Features
{'task_management': 'Recurring tasks with calendar-anchored scheduling', 'recurrence_types': ['once', 'daily', 'weekly (with day selection)', 'monthly (with date selection)', 'custom interval'], 'timed_tasks': 'Optional scheduled times for tasks - same task can have multiple time slots per day', 'instance_generation': 'Just-in-time generation - next instance created only when previous is completed', 'organisation_structure': 'Organisations > Departments > Users with role-based permissions', 'device_sharing': 'QR code joining, PIN authentication, device remembers recent users'}

## Key Models
{'Organisation': 'Root entity with billing, timezone, QR token', 'User': 'Has PIN, role (admin/manager/user), permissions JSON', 'Department': 'Groups users, tasks assigned to departments', 'Routine': 'Container for related tasks, can be toggled active/inactive', 'Task': 'Template with recurrence config and optional scheduledTimes array', 'TaskInstance': 'Specific occurrence of a task with dueDate (DateTime) and status'}

