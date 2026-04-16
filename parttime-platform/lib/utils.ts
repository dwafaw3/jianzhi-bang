import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

export function formatDateTime(date: string | Date): string {
  const d = new Date(date)
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatReward(reward: number): string {
  return `¥${reward.toFixed(0)}`
}

export function getStatusText(status: string): string {
  const statusMap: Record<string, string> = {
    open: '招募中',
    in_progress: '进行中',
    completed: '已完成',
    cancelled: '已取消',
    pending: '待审核',
    approved: '已通过',
    rejected: '已拒绝',
  }
  return statusMap[status] || status
}

export function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    open: 'bg-green-100 text-green-800',
    in_progress: 'bg-blue-100 text-blue-800',
    completed: 'bg-gray-100 text-gray-800',
    cancelled: 'bg-red-100 text-red-800',
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  }
  return colorMap[status] || 'bg-gray-100 text-gray-800'
}

export const CATEGORIES = [
  { value: '外卖配送', label: '外卖配送' },
  { value: '家教辅导', label: '家教辅导' },
  { value: '促销推广', label: '促销推广' },
  { value: '礼仪模特', label: '礼仪模特' },
  { value: '客服支持', label: '客服支持' },
  { value: '数据录入', label: '数据录入' },
  { value: '翻译兼职', label: '翻译兼职' },
  { value: '设计美工', label: '设计美工' },
  { value: '视频剪辑', label: '视频剪辑' },
  { value: '其他兼职', label: '其他兼职' },
]

export const LOCATIONS = [
  { value: '不限', label: '不限' },
  { value: '线上', label: '线上' },
  { value: '北京市', label: '北京市' },
  { value: '上海市', label: '上海市' },
  { value: '广州市', label: '广州市' },
  { value: '深圳市', label: '深圳市' },
  { value: '杭州市', label: '杭州市' },
  { value: '成都市', label: '成都市' },
  { value: '武汉市', label: '武汉市' },
  { value: '西安市', label: '西安市' },
  { value: '南京市', label: '南京市' },
  { value: '重庆市', label: '重庆市' },
]
