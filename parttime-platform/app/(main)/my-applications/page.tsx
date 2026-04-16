'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Clock, CheckCircle, XCircle, Briefcase } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDate, formatReward, getStatusText } from '@/lib/utils'
import type { Application, Task } from '@/types'

interface ApplicationWithTask extends Application {
  task?: Task
}

export default function MyApplicationsPage() {
  const router = useRouter()
  const supabase = createClient()
  const [applications, setApplications] = useState<ApplicationWithTask[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      
      if (!authUser) {
        router.push('/login')
        return
      }

      const { data: profile } = await supabase
        .from('users')
        .select('role')
        .eq('id', authUser.id)
        .single()
      
      if (profile?.role !== 'worker') {
        alert('只有求职者才能访问此页面')
        router.push('/')
        return
      }

      fetchApplications(authUser.id)
    }
    checkUser()
  }, [])

  const fetchApplications = async (userId: string) => {
    setLoading(true)
    const { data, error } = await supabase
      .from('applications')
      .select('*, task:tasks(*)')
      .eq('worker_id', userId)
      .order('created_at', { ascending: false })

    if (!error && data) {
      setApplications(data)
    }
    setLoading(false)
  }

  const filteredApplications = applications.filter(app => {
    if (filter === 'all') return true
    return app.status === filter
  })

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'warning'
      case 'approved': return 'success'
      case 'rejected': return 'danger'
      default: return 'default'
    }
  }

  const stats = {
    total: applications.length,
    pending: applications.filter(a => a.status === 'pending').length,
    approved: applications.filter(a => a.status === 'approved').length,
    rejected: applications.filter(a => a.status === 'rejected').length,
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
      <h1 className="text-2xl font-bold mb-6">我的申请</h1>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Card className="p-4 text-center cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => setFilter('all')}>
          <p className="text-2xl font-bold text-primary-600">{stats.total}</p>
          <p className="text-sm text-gray-500">全部申请</p>
        </Card>
        <Card className="p-4 text-center cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => setFilter('pending')}>
          <p className="text-2xl font-bold text-yellow-500">{stats.pending}</p>
          <p className="text-sm text-gray-500">待审核</p>
        </Card>
        <Card className="p-4 text-center cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => setFilter('approved')}>
          <p className="text-2xl font-bold text-green-500">{stats.approved}</p>
          <p className="text-sm text-gray-500">已通过</p>
        </Card>
        <Card className="p-4 text-center cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => setFilter('rejected')}>
          <p className="text-2xl font-bold text-red-500">{stats.rejected}</p>
          <p className="text-sm text-gray-500">已拒绝</p>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {[
          { key: 'all', label: '全部' },
          { key: 'pending', label: '待审核' },
          { key: 'approved', label: '已通过' },
          { key: 'rejected', label: '已拒绝' },
        ].map(tab => (
          <Button
            key={tab.key}
            variant={filter === tab.key ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFilter(tab.key as typeof filter)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Applications List */}
      {filteredApplications.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="text-6xl mb-4">
            {filter === 'all' ? '📋' : '🔍'}
          </div>
          <h3 className="text-lg font-medium mb-2">
            {filter === 'all' ? '还没有申请记录' : '暂无符合条件的申请'}
          </h3>
          <p className="text-gray-500 mb-4">
            {filter === 'all' 
              ? '去首页看看有什么兼职吧' 
              : '试试切换筛选条件'}
          </p>
          {filter === 'all' && (
            <Link href="/">
              <Button>浏览任务</Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredApplications.map((app) => (
            <Card key={app.id}>
              <CardContent className="p-4">
                {app.task && (
                  <Link href={`/tasks/${app.task.id}`}>
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Briefcase className="w-4 h-4 text-gray-400" />
                          <span className="font-medium hover:text-primary-600">
                            {app.task.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-3 text-sm text-gray-500">
                          <span className="text-green-600 font-medium">
                            {formatReward(app.task.reward)}
                          </span>
                          <span>{app.task.location}</span>
                          <span>{app.task.category}</span>
                        </div>
                      </div>
                      <Badge variant={getStatusBadgeVariant(app.status)}>
                        <span className="flex items-center">
                          {app.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                          {app.status === 'approved' && <CheckCircle className="w-3 h-3 mr-1" />}
                          {app.status === 'rejected' && <XCircle className="w-3 h-3 mr-1" />}
                          {getStatusText(app.status)}
                        </span>
                      </Badge>
                    </div>

                    {app.message && (
                      <p className="text-sm text-gray-600 mb-2 pl-6">
                        我的留言：{app.message}
                      </p>
                    )}

                    <p className="text-xs text-gray-400 pl-6">
                      申请时间：{formatDate(app.created_at)}
                    </p>
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
