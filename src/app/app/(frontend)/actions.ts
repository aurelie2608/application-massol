'use server'

import config from '@payload-config'
import { getPayload } from 'payload'
import { clearAppSession, getCurrentUser, setAppSession } from '@/lib/app-auth'
import { insertTimeEntry } from '@/lib/supabase-time-entries'
import { EMPLOYEE_NAMES, normalizeEmployeeName } from '@/lib/employees'

type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string }

function messageFromError(error: unknown) {
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message
  }
  return 'Une erreur est survenue. Veuillez réessayer.'
}

export async function loginAction(
  employeeName: string,
  password: string,
): Promise<ActionResult<{ mustChangePassword: boolean }>> {
  const canonicalName = EMPLOYEE_NAMES.find(
    (name) => normalizeEmployeeName(name) === normalizeEmployeeName(employeeName),
  )
  if (!canonicalName || typeof password !== 'string' || password.length > 128) {
    return { success: false, error: "Nom d'utilisateur ou mot de passe incorrect." }
  }

  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'users',
      overrideAccess: true,
      depth: 0,
      limit: 1,
      where: { name: { equals: canonicalName } },
    })
    const account = docs[0]
    if (!account) {
      return { success: false, error: "Nom d'utilisateur ou mot de passe incorrect." }
    }

    const result = await payload.login({
      collection: 'users',
      overrideAccess: false,
      data: { email: account.email, password },
    })
    if (!result.token || !result.user) {
      return { success: false, error: "Nom d'utilisateur ou mot de passe incorrect." }
    }

    await setAppSession(result.token, result.exp)
    return {
      success: true,
      data: { mustChangePassword: result.user.mustChangePassword },
    }
  } catch {
    return { success: false, error: "Nom d'utilisateur ou mot de passe incorrect." }
  }
}

export async function logoutAction(): Promise<ActionResult> {
  await clearAppSession()
  return { success: true, data: undefined }
}

export async function changePasswordAction(
  password: string,
  confirmation: string,
): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Votre session a expiré.' }
  if (password !== confirmation) {
    return { success: false, error: 'Les deux mots de passe ne correspondent pas.' }
  }
  if (password.length < 10 || password.length > 128) {
    return {
      success: false,
      error: 'Le mot de passe doit contenir au moins 10 caractères.',
    }
  }
  if (password === 'Bienvenue2026!') {
    return {
      success: false,
      error: 'Choisissez un mot de passe différent du mot de passe temporaire.',
    }
  }

  try {
    const payload = await getPayload({ config })
    await payload.update({
      collection: 'users',
      id: user.id,
      data: { password, mustChangePassword: false },
      context: { allowInitialPasswordChange: true },
      overrideAccess: false,
      user,
    })
    const login = await payload.login({
      collection: 'users',
      overrideAccess: false,
      data: { email: user.email, password },
    })
    if (!login.token) throw new Error('Impossible de renouveler la session.')
    await setAppSession(login.token, login.exp)
    return { success: true, data: undefined }
  } catch (error) {
    return { success: false, error: messageFromError(error) }
  }
}

function parseEntryInput(input: {
  date: string
  startTime: string
  endTime: string
  breakMinutes: number
  details: { client: string; minutes: number }[]
  dayDetail: string
}) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/
  const date = typeof input?.date === 'string' && datePattern.test(input.date)
    ? new Date(`${input.date}T00:00:00Z`)
    : null
  if (!date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== input.date) {
    throw new Error('La date est invalide.')
  }
  if (!timePattern.test(input.startTime) || !timePattern.test(input.endTime)) {
    throw new Error('Les horaires sont invalides.')
  }
  const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  const duration = toMinutes(input.endTime) - toMinutes(input.startTime)
  if (duration <= 0) throw new Error("L'heure de fin doit être postérieure à l'heure de début.")
  if (!Number.isInteger(input.breakMinutes) || input.breakMinutes < 0 || input.breakMinutes >= duration) {
    throw new Error('Le temps de pause est invalide.')
  }
  if (!Array.isArray(input.details) || input.details.length < 1 || input.details.length > 30) {
    throw new Error('Ajoutez entre 1 et 30 lignes client.')
  }

  const details = input.details.map((detail) => {
    const client = typeof detail?.client === 'string' ? detail.client.trim() : ''
    const minutes = detail?.minutes
    if (!client || client.length > 120 || !Number.isInteger(minutes) || minutes < 1 || minutes > duration) {
      throw new Error('Chaque ligne client doit contenir un nom et une durée valide.')
    }
    return { client, minutes }
  })

  if (details.reduce((sum, detail) => sum + detail.minutes, 0) !== duration - input.breakMinutes) {
    throw new Error('Le total des temps clients doit correspondre au temps travaillé net.')
  }
  if (typeof input.dayDetail !== 'string') throw new Error('Le détail de la journée est invalide.')
  const dayDetail = input.dayDetail.trim()
  if (dayDetail.length > 4000) throw new Error('Le détail de la journée est trop long.')
  return { ...input, details, dayDetail }
}

export async function createTimeEntryAction(
  input: Parameters<typeof parseEntryInput>[0],
): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Votre session a expiré.' }
  if (user.mustChangePassword) {
    return { success: false, error: "Vous devez d'abord définir votre mot de passe." }
  }

  let data
  try {
    data = parseEntryInput(input)
  } catch (error) {
    return { success: false, error: messageFromError(error) }
  }
  try {
    await insertTimeEntry(user, data)
    return { success: true, data: undefined }
  } catch {
    return { success: false, error: 'Impossible d’enregistrer la saisie dans Supabase. Veuillez réessayer.' }
  }
}
