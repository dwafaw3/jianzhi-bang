export type UserRole = 'employer' | 'worker'

export type TaskStatus = 'open' | 'in_progress' | 'completed' | 'cancelled'

export type ApplicationStatus = 'pending' | 'approved' | 'rejected'

export type NotificationType = 
  | 'application_received'
  | 'application_approved'
  | 'application_rejected'
  | 'task_completed'
  | 'task_created'

export interface User {
  id: string
  email: string
  role: UserRole
  name: string
  phone?: string
  avatar_url?: string
  created_at: string
}

export interface Task {
  id: string
  employer_id: string
  employer?: User
  title: string
  description: string
  reward: number
  location: string
  category: string
  deadline: string
  status: TaskStatus
  created_at: string
  applications?: Application[]
}

export interface Application {
  id: string
  task_id: string
  worker_id: string
  worker?: User
  task?: Task
  message: string
  status: ApplicationStatus
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  content: string
  is_read: boolean
  created_at: string
}

export interface TaskFilters {
  category?: string
  location?: string
  minReward?: number
  maxReward?: number
  status?: TaskStatus
}
