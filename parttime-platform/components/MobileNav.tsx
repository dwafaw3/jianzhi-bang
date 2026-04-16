'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Search, Plus, List, Bell, User } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MobileNavProps {
  role?: 'employer' | 'worker'
}

export default function MobileNav({ role }: MobileNavProps) {
  const pathname = usePathname()

  const workerNavItems = [
    { href: '/', icon: Home, label: '首页' },
    { href: '/notifications', icon: Bell, label: '消息' },
    { href: '/my-applications', icon: List, label: '申请' },
    { href: '/profile', icon: User, label: '我的' },
  ]

  const employerNavItems = [
    { href: '/', icon: Home, label: '首页' },
    { href: '/tasks/create', icon: Plus, label: '发布' },
    { href: '/my-tasks', icon: List, label: '任务' },
    { href: '/profile', icon: User, label: '我的' },
  ]

  const navItems = role === 'employer' ? employerNavItems : workerNavItems

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 md:hidden z-50">
      <div className="grid grid-cols-4 gap-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center py-2 px-1 text-xs',
                isActive ? 'text-primary-600' : 'text-gray-500'
              )}
            >
              <item.icon className={cn('w-5 h-5 mb-1', isActive && 'text-primary-600')} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
