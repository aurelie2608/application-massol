import config from '@payload-config'
import { getPayload } from 'payload'
import { getCurrentUser } from '@/lib/app-auth'
import { serializeEntry } from '@/lib/entry-view'
import { selectTimeEntries } from '@/lib/supabase-time-entries'
import MassolApp from './massol-app'

export default async function HomePage() {
  const user = await getCurrentUser()
  if (!user) return <MassolApp initialUser={null} initialEntries={[]} />

  const initialUser = {
    id: user.id,
    name: user.name,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  }
  if (user.mustChangePassword) {
    return <MassolApp key={`${user.id}:setup`} initialUser={initialUser} initialEntries={[]} />
  }

  const payload = await getPayload({ config })
  const legacy = []
  for (let page = 1;; page++) {
    const result = await payload.find({
      collection: 'time-entries',
      depth: 1,
      limit: 200,
      page,
      sort: ['-date', 'id'],
      overrideAccess: false,
      user,
    })
    legacy.push(...result.docs.map(serializeEntry))
    if (!result.hasNextPage) break
  }
  let entries = legacy
  let historyWarning = ''
  try {
    const names = new Map([[String(user.id), user.name]])
    if (user.role === 'administrator') {
      const { docs } = await payload.find({
        collection: 'users',
        depth: 0,
        pagination: false,
        select: { name: true },
        overrideAccess: false,
        user,
      })
      for (const employee of docs) names.set(String(employee.id), employee.name)
    }
    const current = await selectTimeEntries(user, names)
    entries = [...current, ...legacy].sort((a, b) => b.date.localeCompare(a.date))
  } catch {
    historyWarning = 'Les saisies Supabase ne sont pas disponibles pour le moment. Seules les anciennes saisies sont affichées.'
  }
  return (
    <MassolApp
      key={user.id}
      initialUser={initialUser}
      initialEntries={entries}
      historyWarning={historyWarning}
    />
  )
}
