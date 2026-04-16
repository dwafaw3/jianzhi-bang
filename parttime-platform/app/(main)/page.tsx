'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, Filter, MapPin, DollarSign, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import TaskCard from '@/components/TaskCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { CATEGORIES, LOCATIONS } from '@/lib/utils'
import type { Task } from '@/types'

function HomeContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [showFilters, setShowFilters] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  
  // Filter states
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [location, setLocation] = useState(searchParams.get('location') || '')
  const [minReward, setMinReward] = useState('')
  const [maxReward, setMaxReward] = useState('')

  useEffect(() => {
    fetchTasks()
  }, [category, location])

  const fetchTasks = async () => {
    setLoading(true)
    let query = supabase
      .from('tasks')
      .select('*, employer:users(*)')
      .eq('status', 'open')
      .order('created_at', { ascending: false })

    if (category) {
      query = query.eq('category', category)
    }

    if (location && location !== '不限') {
      query = query.eq('location', location)
    }

    if (minReward) {
      query = query.gte('reward', parseInt(minReward))
    }

    if (maxReward) {
      query = query.lte('reward', parseInt(maxReward))
    }

    const { data, error } = await query

    if (!error && data) {
      // Filter by search keyword on client side
      let filteredData = data
      if (searchKeyword) {
        const keyword = searchKeyword.toLowerCase()
        filteredData = data.filter(
          (task) =>
            task.title.toLowerCase().includes(keyword) ||
            task.description.toLowerCase().includes(keyword)
        )
      }
      setTasks(filteredData)
    }
    setLoading(false)
  }

  const handleSearch = () => {
    fetchTasks()
  }

  const clearFilters = () => {
    setCategory('')
    setLocation('')
    setMinReward('')
    setMaxReward('')
    setSearchKeyword('')
  }

  const hasActiveFilters = category || location || minReward || maxReward || searchKeyword

  return (
    <div>
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-6 md:p-10 mb-8 text-white">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">找到适合你的兼职</h1>
        <p className="text-primary-100 mb-6">海量兼职岗位，灵活工作安排</p>
        
        {/* Search Bar */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              type="text"
              placeholder="搜索任务..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="pl-10 h-12 bg-white"
            />
          </div>
          <Button 
            onClick={() => setShowFilters(!showFilters)}
            variant="secondary"
            className="h-12 px-4"
          >
            <Filter className="w-5 h-5" />
            <span className="hidden sm:ml-2 sm:inline">筛选</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <Card className="p-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">筛选条件</h3>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="text-sm text-primary-600 hover:underline">
                清除筛选
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm text-gray-600 mb-1 block">分类</label>
              <Select
                options={[{ value: '', label: '全部分类' }, ...CATEGORIES]}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 mb-1 block">地点</label>
              <Select
                options={LOCATIONS}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 mb-1 block">最低报酬</label>
              <Input
                type="number"
                placeholder="0"
                value={minReward}
                onChange={(e) => setMinReward(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 mb-1 block">最高报酬</label>
              <Input
                type="number"
                placeholder="不限"
                value={maxReward}
                onChange={(e) => setMaxReward(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={handleSearch}>应用筛选</Button>
          </div>
        </Card>
      )}

      {/* Active Filter Tags */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 mb-6">
          {searchKeyword && (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm">
              关键词: {searchKeyword}
              <X className="w-4 h-4 ml-1 cursor-pointer" onClick={() => { setSearchKeyword(''); fetchTasks(); }} />
            </span>
          )}
          {category && (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm">
              {CATEGORIES.find(c => c.value === category)?.label}
              <X className="w-4 h-4 ml-1 cursor-pointer" onClick={() => { setCategory(''); fetchTasks(); }} />
            </span>
          )}
          {location && location !== '不限' && (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm">
              {location}
              <X className="w-4 h-4 ml-1 cursor-pointer" onClick={() => { setLocation(''); fetchTasks(); }} />
            </span>
          )}
          {(minReward || maxReward) && (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-sm">
              报酬: {minReward || '0'} - {maxReward || '不限'}
              <X className="w-4 h-4 ml-1 cursor-pointer" onClick={() => { setMinReward(''); setMaxReward(''); fetchTasks(); }} />
            </span>
          )}
        </div>
      )}

      {/* Tasks Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="p-4 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/3"></div>
            </Card>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">暂无符合条件的工作</h3>
          <p className="text-gray-500 mb-4">试试调整筛选条件或清除筛选</p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters}>清除筛选</Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} showEmployer />
          ))}
        </div>
      )}
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Card key={i} className="p-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
            <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-1/3"></div>
          </Card>
        ))}
      </div>
    }>
      <HomeContent />
    </Suspense>
  )
}
