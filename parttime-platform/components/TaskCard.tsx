'use client'

import Link from 'next/link'
import { MapPin, Clock, DollarSign, Briefcase } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Task } from '@/types'
import { formatDate, formatReward, getStatusText, getStatusColor } from '@/lib/utils'

interface TaskCardProps {
  task: Task
  showEmployer?: boolean
}

export default function TaskCard({ task, showEmployer }: TaskCardProps) {
  const statusVariant = task.status === 'open' ? 'success' : 
                        task.status === 'in_progress' ? 'info' : 
                        task.status === 'completed' ? 'default' : 'danger'

  return (
    <Link href={`/tasks/${task.id}`}>
      <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex justify-between items-start mb-3">
          <h3 className="font-semibold text-gray-900 line-clamp-1 flex-1 pr-2">
            {task.title}
          </h3>
          <Badge variant={statusVariant}>{getStatusText(task.status)}</Badge>
        </div>

        <div className="space-y-2 mb-3">
          <div className="flex items-center text-sm text-gray-600">
            <DollarSign className="w-4 h-4 mr-1 text-green-600" />
            <span className="font-medium text-green-600">{formatReward(task.reward)}</span>
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="w-4 h-4 mr-1" />
            <span>{task.location}</span>
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <Briefcase className="w-4 h-4 mr-1" />
            <span>{task.category}</span>
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <Clock className="w-4 h-4 mr-1" />
            <span>截止 {formatDate(task.deadline)}</span>
          </div>
        </div>

        <p className="text-sm text-gray-500 line-clamp-2 mb-3">
          {task.description}
        </p>

        {showEmployer && task.employer && (
          <div className="pt-3 border-t border-gray-100">
            <div className="flex items-center text-sm text-gray-500">
              <span>发布者：{task.employer.name}</span>
            </div>
          </div>
        )}
      </Card>
    </Link>
  )
}
