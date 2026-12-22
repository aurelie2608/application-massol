import 'server-only'

import { createClient } from '@supabase/supabase-js'
import { projectId } from '../../utils/supabase/info'
import type { User } from '@/payload-types'
import type { EntryView } from './entry-view'

type EntryInput = Pick<
  EntryView,
  'date' | 'startTime' | 'endTime' | 'breakMinutes' | 'details' | 'dayDetail'
>

function table() {
  const key = process.env.SUPABASE_SECRET_KEY
  if (!key || !projectId) throw new Error('Configuration Supabase manquante.')

  return createClient(`https://${projectId}.supabase.co`, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  }).from('time_entries')
}

export async function insertTimeEntry(user: User, input: EntryInput) {
  if (user.mustChangePassword) throw new Error('Changement de mot de passe requis.')
  const { error } = await table().insert({
    employee_id: String(user.id),
    date: input.date,
    start_time: input.startTime,
    end_time: input.endTime,
    break_minutes: input.breakMinutes,
    details: input.details,
    day_detail: input.dayDetail,
  })
  if (error) throw new Error('Échec de l’insertion Supabase.')
}

export async function selectTimeEntries(user: User, names: Map<string, string>): Promise<EntryView[]> {
  if (user.mustChangePassword) return []
  const entries: EntryView[] = []

  for (;;) {
    const query = table()
      .select('id,employee_id,date,start_time,end_time,break_minutes,total_minutes,details,day_detail', { count: 'exact' })
      .order('date', { ascending: false })
      .order('id', { ascending: true })
      .range(entries.length, entries.length + 499)
    if (user.role !== 'administrator') query.eq('employee_id', String(user.id))

    const { data, error, count } = await query
    if (error) throw new Error('Échec de la lecture Supabase.')
    for (const row of data) {
      entries.push({
        id: `supabase:${row.id}`,
        employeeId: row.employee_id,
        employeeName: names.get(row.employee_id) ?? 'Employé',
        date: row.date,
        startTime: row.start_time.slice(0, 5),
        endTime: row.end_time.slice(0, 5),
        breakMinutes: row.break_minutes,
        totalMinutes: row.total_minutes,
        details: row.details,
        dayDetail: row.day_detail,
      })
    }
    if (!data.length || (count !== null && entries.length >= count)) return entries
  }
}
