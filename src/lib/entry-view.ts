import type { TimeEntry } from '@/payload-types'

export type EntryView = {
  id: string
  employeeId: string
  employeeName: string
  date: string
  startTime: string
  endTime: string
  breakMinutes: number
  totalMinutes: number
  details: { client: string; minutes: number }[]
  dayDetail: string
}

export function serializeEntry(entry: TimeEntry): EntryView {
  const employee =
    typeof entry.employee === 'object' ? entry.employee : null

  return {
    id: entry.id,
    employeeId: employee?.id ?? String(entry.employee),
    employeeName: employee?.name ?? 'Employé',
    date: entry.date.slice(0, 10),
    startTime: entry.startTime,
    endTime: entry.endTime,
    breakMinutes: entry.breakMinutes,
    totalMinutes: entry.totalMinutes,
    details: entry.details.map(({ client, minutes }) => ({ client, minutes })),
    dayDetail: entry.dayDetail ?? '',
  }
}
