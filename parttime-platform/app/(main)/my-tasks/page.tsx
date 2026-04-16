'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Clock, CheckCircle, Users, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatReward, getStatusText } from '@/lib/utils'
import type { Task, User, Application } from '@/types'

export default function MyTasksPage() {
  const router = useRouter()
  const supabase = createClient()
  const [tasks, setTasks] = useState<(Task & { applications_count?: number })[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTask, setSelectedTask] = useState<(Task & { applications?: Application[] }) | null>(null)
  const [showApplications, setShowApplications] = useState(false)

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      
      if (!authUser) {
        router.push('/login')
        return
      }

      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single()
      
      if (profile?.role !== 'employer') {
        alert('只有雇主才能访问此页面')
        router.push('/')
        return
      }

      fetchTasks(authUser.id)
    }
    checkUser()
  }, [])

  const fetchTasks = async (userId: string) => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tasks')
      .select('*, applications(count)')
      .eq('employer_id', userId)
      .order('created_at', { ascending: false })

    if (!error && data) {
      setTasks(data.map(t => ({
        ...t,
        applications_count: t.applications?.[0]?.count || 0
      })))
    }
    setLoading(false)
  }

  const fetchApplications = async (task: Task) => {
    setSelectedTask({ ...task, applications: [] })
    setShowApplications(true)

    const { data } = await supabase
      .from('applications')
      .select('*, worker:users(*)')
      .eq('task_id', task.id)
      .order('created_at', { ascending: false })

    setSelectedTask(prev => prev ? { ...prev, applications: data || [] } : null)
  }

  const handleApplication = async (application: Application, status: 'approved' | 'rejected') => {
    const { error } = await supabase
      .from('applications')
      .update({ status })
      .eq('id', application.id)

    if (!error) {
      // Send notification
      await supabase.from('notifications').insert({
        user_id: application.worker_id,
        type: status === 'approved' ? 'application_approved' : 'application_rejected',
        content: status === 'approved' 
          ? `恭喜！你申请的任务「${selectedTask?.title}」已通过审核`
          : `很遗憾，你申请的任务「${selectedTask?.title}」未通过审核`,
      })

      // If approved, update task status
      if (status === 'approved') {
        await supabase
          .from('tasks')
          .update({ status: 'in_progress' })
          .eq('id', selectedTask!.id)

        // Reject other pending applications
        await supabase
          .from('applications')
          .update({ status: 'rejected' })
          .eq('task_id', selectedTask!.id)
          .neq('id', application.id)
          .eq('status', 'pending')
      }

      // Refresh applications
      if (selectedTask) {
        fetchApplications(selectedTask)
      }
    }
  }

  const handleCompleteTask = async (taskId: string) => {
    if (!confirm('确定要标记此任务为已完成吗？')) return

    await supabase
      .from('tasks')
      .update({ status: 'completed' })
      .eq('id', taskId)

    // Notify accepted worker
    const { data: acceptedApp } = await supabase
      .from('applications')
      .select('worker_id')
      .eq('task_id', taskId)
      .eq('status', 'approved')
      .single()

    if (acceptedApp) {
      const { data: task } = await supabase
        .from('tasks')
        .select('title')
        .eq('id', taskId)
        .single()

      await supabase.from('notifications').insert({
        user_id: acceptedApp.worker_id,
        type: 'task_completed',
        content: `任务「${task?.title}」已标记为已完成！`,
      })
    }

    // Refresh tasks
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (authUser) {
      fetchTasks(authUser.id)
    }
    setShowApplications(false)
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'open': return 'success'
      case 'in_progress': return 'info'
      case 'completed': return 'default'
      case 'cancelled': return 'danger'
      default: return 'default'
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="p-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-600" />
          <p className="mt-4 text-gray-500">加载中...</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">我的任务</h1>
        <Link href="/tasks/create">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            发布新任务
          </Button>
        </Link>
      </div>

      {tasks.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="text-6xl mb-4">📋</div>
          <h3 className="text-lg font-medium mb-2">还没有发布任务</h3>
          <p className="text-gray-500 mb-4">开始发布你的第一个兼职任务吧</p>
          <Link href="/tasks/create">
            <Button>发布任务</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <Card key={task.id}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Link href={`/tasks/${task.id}`} className="font-semibold hover:text-primary-600">
                        {task.title}
                      </Link>
                      <Badge variant={getStatusBadgeVariant(task.status)}>
                        {getStatusText(task.status)}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm text-gray-500">
                      <span className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        {formatDate(task.deadline)}
                      </span>
                      <span className="flex items-center text-green-600 font-medium">
                        ¥{task.reward}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {task.status === 'open' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => fetchApplications(task)}
                      >
                        <Users className="w-4 h-4 mr-1" />
                        {task.applications_count || 0} 申请
                      </Button>
                    )}
                    {task.status === 'in_progress' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => fetchApplications(task)}
                      >
                        查看
                      </Button>
                    )}
                    {(task.status === 'open' || task.status === 'in_progress') && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleCompleteTask(task.id)}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        完成
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Applications Modal */}
      {showApplications && selectedTask && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-lg">收到的申请</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setShowApplications(false)}>
                ✕
              </Button>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
              {selectedTask.applications?.length === 0 ? (
                <p className="text-center text-gray-500 py-8">暂无申请</p>
              ) : (
                <div className="space-y-4">
                  {selectedTask.applications?.map((app) => (
                    <div key={app.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium">{app.worker?.name || '匿名用户'}</p>
                          <p className="text-sm text-gray-500">{app.worker?.email}</p>
                        </div>
                        <Badge 
                          variant={
                            app.status === 'approved' ? 'success' : 
                            app.status === 'rejected' ? 'danger' : 'warning'
                          }
                        >
                          {getStatusText(app.status)}
                        </Badge>
                      </div>
                      {app.message && (
                        <p className="text-sm text-gray-600 mb-3">{app.message}</p>
                      )}
                      <p className="text-xs text-gray-400 mb-2">
                        申请时间：{formatDate(app.created_at)}
                      </p>
                      {app.status === 'pending' && selectedTask.status === 'open' && (
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            onClick={() => handleApplication(app, 'approved')}
                          >
                            通过
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleApplication(app, 'rejected')}
                          >
                            拒绝
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
