'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { User, Mail, Phone, Briefcase, Edit2, Loader2, Save, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { User as UserType } from '@/types'

export default function ProfilePage() {
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState<UserType | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [editing, setEditing] = useState(false)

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

      if (profile) {
        setUser(profile)
        setName(profile.name || '')
        setPhone(profile.phone || '')
      }
      setLoading(false)
    }
    checkUser()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const { error } = await supabase
        .from('users')
        .update({ 
          name,
          phone,
        })
        .eq('id', user!.id)

      if (error) throw error

      setUser(prev => prev ? { ...prev, name, phone } : null)
      setEditing(false)
      alert('保存成功！')
    } catch (err) {
      console.error(err)
      alert('保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    if (!confirm('确定要退出登录吗？')) return
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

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
      <h1 className="text-2xl font-bold mb-6">个人中心</h1>

      {/* Profile Card */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>基本信息</CardTitle>
            {!editing ? (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Edit2 className="w-4 h-4 mr-1" />
                编辑
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => {
                  setEditing(false)
                  setName(user?.name || '')
                  setPhone(user?.phone || '')
                }}>
                  取消
                </Button>
                <Button size="sm" onClick={handleSave} disabled={saving}>
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-1" />
                  )}
                  保存
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar */}
          <div className="flex items-center">
            <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mr-6">
              <User className="w-10 h-10 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">头像</p>
              <p className="text-xs text-gray-400">暂不支持自定义头像</p>
            </div>
          </div>

          {/* Info Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                <User className="w-4 h-4 mr-1 text-gray-400" />
                姓名
              </label>
              {editing ? (
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="请输入姓名"
                />
              ) : (
                <p className="text-gray-900 py-2">{user?.name || '未设置'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                <Mail className="w-4 h-4 mr-1 text-gray-400" />
                邮箱
              </label>
              <p className="text-gray-900 py-2">{user?.email}</p>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                <Phone className="w-4 h-4 mr-1 text-gray-400" />
                手机号
              </label>
              {editing ? (
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="请输入手机号"
                />
              ) : (
                <p className="text-gray-900 py-2">{user?.phone || '未设置'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                <Briefcase className="w-4 h-4 mr-1 text-gray-400" />
                角色
              </label>
              <div className="py-2">
                <Badge variant={user?.role === 'employer' ? 'info' : 'success'}>
                  {user?.role === 'employer' ? '雇主' : '求职者'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <p className="text-xs text-gray-400">
              注册时间：{user?.created_at ? new Date(user.created_at).toLocaleDateString('zh-CN') : '-'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <Card>
        <CardContent className="p-4">
          <Button 
            variant="outline" 
            className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4 mr-2" />
            退出登录
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
