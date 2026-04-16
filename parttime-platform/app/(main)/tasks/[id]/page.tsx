'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, MapPin, Clock, DollarSign, Briefcase, User, CheckCircle, XCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { formatDate, formatReward, getStatusText } from '@/lib/utils'
import type { Task, User as UserType, Application } from '@/types'

export default function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const supabase = createClient()
  const [task, setTask] = useState<Task | null>(null)
  const [user, setUser] = useState<UserType | null>(null)
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState(false)
  const [applicationMessage, setApplicationMessage] = useState('')
  const [hasApplied, setHasApplied] = useState(false)
  const [existingApplication, setExistingApplication] = useState<Application | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      
      if (authUser) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single()
        setUser(profile)

        // Check if already applied
        const { data: application } = await supabase
          .from('applications')
          .select('*')
          .eq('task_id', id)
          .eq('worker_id', authUser.id)
          .single()
        
        if (application) {
          setHasApplied(true)
          setExistingApplication(application)
        }
      }

      const { data: taskData } = await supabase
        .from('tasks')
        .select('*, employer:users(*)')
        .eq('id', id)
        .single()
      
      setTask(taskData)
      setLoading(false)
    }
    fetchData()
  }, [id])

  const handleApply = async () => {
    if (!user) {
      router.push('/login')
      return
    }

    if (user.role !== 'worker') {
      alert('只有求职者才能申请任务')
      return
    }

    setApplying(true)
    try {
      const { error } = await supabase.from('applications').insert({
        task_id: id,
        worker_id: user.id,
        message: applicationMessage || '我想申请这个任务',
      })

      if (error) throw error

      // Create notification for employer
      if (task?.employer) {
        await supabase.from('notifications').insert({
          user_id: task.employer.id,
          type: 'application_received',
          content: `求职者 ${user.name} 申请了你的任务「${task.title}」`,
        })
      }

      setHasApplied(true)
      alert('申请成功！等待雇主审核')
    } catch (err) {
      console.error(err)
      alert('申请失败，请稍后重试')
    } finally {
      setApplying(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="p-6 animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-3/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
        </Card>
      </div>
    )
  }

  if (!task) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="p-12 text-center">
          <h2 className="text-xl font-medium mb-4">任务不存在或已被删除</h2>
          <Link href="/">
            <Button>返回首页</Button>
          </Link>
        </Card>
      </div>
    )
  }

  const isOwner = user?.id === task.employer_id
  const statusVariant = task.status === 'open' ? 'success' : 
                        task.status === 'in_progress' ? 'info' : 
                        task.status === 'completed' ? 'default' : 'danger'

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <Link href="/" className="inline-flex items-center text-gray-600 hover:text-primary-600 mb-4">
        <ArrowLeft className="w-4 h-4 mr-1" />
        返回
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="text-xl">{task.title}</CardTitle>
                <Badge variant={statusVariant}>{getStatusText(task.status)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Task Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center">
                  <DollarSign className="w-5 h-5 text-green-600 mr-2" />
                  <div>
                    <p className="text-sm text-gray-500">报酬</p>
                    <p className="font-semibold text-green-600">{formatReward(task.reward)}</p>
                  </div>
                </div>
                <div className="flex items-center">
                  <MapPin className="w-5 h-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-sm text-gray-500">地点</p>
                    <p className="font-medium">{task.location}</p>
                  </div>
                </div>
                <div className="flex items-center">
                  <Briefcase className="w-5 h-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-sm text-gray-500">分类</p>
                    <p className="font-medium">{task.category}</p>
                  </div>
                </div>
                <div className="flex items-center">
                  <Clock className="w-5 h-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-sm text-gray-500">截止日期</p>
                    <p className="font-medium">{formatDate(task.deadline)}</p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="font-semibold mb-2">任务描述</h3>
                <p className="text-gray-600 whitespace-pre-wrap">{task.description}</p>
              </div>

              {/* Employer Info */}
              {task.employer && (
                <div className="pt-4 border-t">
                  <h3 className="font-semibold mb-2">发布者信息</h3>
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                      <User className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-medium">{task.employer.name}</p>
                      <p className="text-sm text-gray-500">发布于 {formatDate(task.created_at)}</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          {/* Apply Card */}
          <Card className="sticky top-24">
            <CardContent className="p-6">
              {task.status !== 'open' ? (
                <div className="text-center py-4">
                  <p className="text-gray-500">该任务已{getStatusText(task.status)}</p>
                </div>
              ) : isOwner ? (
                <div className="text-center py-4">
                  <p className="text-gray-500 mb-4">这是你发布的任务</p>
                  <Link href="/my-tasks">
                    <Button variant="outline" className="w-full">查看申请</Button>
                  </Link>
                </div>
              ) : hasApplied ? (
                <div className="text-center py-4">
                  <div className="flex justify-center mb-2">
                    {existingApplication?.status === 'approved' ? (
                      <CheckCircle className="w-12 h-12 text-green-500" />
                    ) : existingApplication?.status === 'rejected' ? (
                      <XCircle className="w-12 h-12 text-red-500" />
                    ) : (
                      <Clock className="w-12 h-12 text-yellow-500" />
                    )}
                  </div>
                  <p className="font-medium mb-2">
                    {existingApplication?.status === 'approved' 
                      ? '申请已通过！' 
                      : existingApplication?.status === 'rejected'
                      ? '申请未通过'
                      : '申请已提交，等待审核'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {existingApplication?.status === 'approved' 
                      ? '请与雇主联系完成任务' 
                      : '请耐心等待雇主审核'}
                  </p>
                </div>
              ) : (
                <>
                  <h3 className="font-semibold mb-4">申请接单</h3>
                  <Textarea
                    placeholder="简单介绍一下自己（可选）"
                    value={applicationMessage}
                    onChange={(e) => setApplicationMessage(e.target.value)}
                    className="mb-4"
                    rows={3}
                  />
                  <Button 
                    className="w-full" 
                    onClick={handleApply}
                    disabled={applying}
                  >
                    {applying ? '提交中...' : '立即申请'}
                  </Button>
                  {!user && (
                    <p className="text-sm text-gray-500 mt-2 text-center">
                      登录后可申请任务
                    </p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
