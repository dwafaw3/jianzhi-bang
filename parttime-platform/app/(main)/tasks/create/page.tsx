'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CATEGORIES, LOCATIONS } from '@/lib/utils'
import type { User } from '@/types'

export default function CreateTaskPage() {
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [reward, setReward] = useState('')
  const [location, setLocation] = useState('线上')
  const [category, setCategory] = useState('')
  const [deadline, setDeadline] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      
      if (authUser) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single()
        
        if (profile?.role !== 'employer') {
          alert('只有雇主才能发布任务')
          router.push('/')
          return
        }
        setUser(profile)
      } else {
        router.push('/login')
        return
      }
      setLoading(false)
    }
    checkUser()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')

    if (!title || !description || !reward || !category || !deadline) {
      setError('请填写所有必填项')
      setSubmitting(false)
      return
    }

    try {
      const { data, error: insertError } = await supabase
        .from('tasks')
        .insert({
          employer_id: user!.id,
          title,
          description,
          reward: parseFloat(reward),
          location,
          category,
          deadline,
          status: 'open',
        })
        .select()
        .single()

      if (insertError) throw insertError

      // Create notification for self
      await supabase.from('notifications').insert({
        user_id: user!.id,
        type: 'task_created',
        content: `任务「${title}」发布成功！`,
      })

      alert('任务发布成功！')
      router.push('/my-tasks')
    } catch (err: any) {
      console.error(err)
      setError(err.message || '发布失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  // Get tomorrow's date as minimum deadline
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split('T')[0]

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="p-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-600" />
          <p className="mt-4 text-gray-500">加载中...</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/" className="inline-flex items-center text-gray-600 hover:text-primary-600 mb-4">
        <ArrowLeft className="w-4 h-4 mr-1" />
        返回
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">发布新任务</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                任务标题 <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                placeholder="例如：外卖配送员、日语翻译"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                required
              />
              <p className="text-xs text-gray-400">{title.length}/100</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                任务描述 <span className="text-red-500">*</span>
              </label>
              <Textarea
                placeholder="详细描述任务内容、要求、工作时间等..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={6}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  报酬（元） <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  placeholder="0"
                  value={reward}
                  onChange={(e) => setReward(e.target.value)}
                  min="1"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  截止日期 <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  min={minDate}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  分类 <span className="text-red-500">*</span>
                </label>
                <Select
                  options={[{ value: '', label: '选择分类' }, ...CATEGORIES]}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  工作地点 <span className="text-red-500">*</span>
                </label>
                <Select
                  options={LOCATIONS}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>

            <div className="pt-4 border-t">
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    发布中...
                  </>
                ) : (
                  '发布任务'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
