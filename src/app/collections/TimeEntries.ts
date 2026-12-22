import type {
  Access,
  CollectionBeforeChangeHook,
  CollectionConfig,
  FieldAccess,
} from 'payload'

type AppUser = {
  collection: 'users'
  id: string | number
  role?: 'employee' | 'administrator'
}

const getAppUser = (user: unknown): AppUser | null => {
  if (
    user &&
    typeof user === 'object' &&
    'collection' in user &&
    (user as { collection?: string }).collection === 'users'
  ) {
    return user as AppUser
  }
  return null
}

const ownEntriesOrAdministrator: Access = ({ req }) => {
  const user = getAppUser(req.user)
  if (!user) return false
  if (user.role === 'administrator') return true
  return { employee: { equals: user.id } }
}

const administratorOnly: Access = ({ req }) =>
  getAppUser(req.user)?.role === 'administrator'

const serverOwnedField: FieldAccess = ({ req }) =>
  getAppUser(req.user)?.role === 'administrator' ||
  req.context.allowTimeEntryCreate === true

function minutesFromTime(value: unknown) {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return null
  const [hours, minutes] = value.split(':').map(Number)
  if (hours > 23 || minutes > 59) return null
  return hours * 60 + minutes
}

const prepareEntry: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation !== 'create') return data

  const user = getAppUser(req.user)
  if (!user) throw new Error('Authentification requise.')

  const start = minutesFromTime(data.startTime)
  const end = minutesFromTime(data.endTime)
  const breakMinutes = Number(data.breakMinutes)
  if (start === null || end === null || end <= start) {
    throw new Error("L'heure de fin doit être postérieure à l'heure de début.")
  }
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0 || breakMinutes >= end - start) {
    throw new Error('Le temps de pause est invalide.')
  }

  const totalMinutes = end - start - breakMinutes
  const clientMinutes = Array.isArray(data.details)
    ? data.details.reduce(
        (sum: number, detail: { minutes?: unknown }) => sum + Number(detail.minutes || 0),
        0,
      )
    : 0

  if (clientMinutes !== totalMinutes) {
    throw new Error('Le total des temps clients doit correspondre au temps travaillé net.')
  }

  return {
    ...data,
    employee: user.id,
    totalMinutes,
  }
}

export const TimeEntries: CollectionConfig = {
  slug: 'time-entries',
  labels: {
    singular: "Saisie d'heures",
    plural: "Saisies d'heures",
  },
  admin: {
    group: 'Suivi des heures',
    defaultColumns: ['employee', 'date', 'totalMinutes', 'createdAt'],
  },
  access: {
    create: ({ req }) => Boolean(getAppUser(req.user)),
    read: ownEntriesOrAdministrator,
    update: administratorOnly,
    delete: administratorOnly,
  },
  hooks: {
    beforeChange: [prepareEntry],
  },
  fields: [
    {
      name: 'employee',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: {
        create: serverOwnedField,
        update: serverOwnedField,
      },
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
          displayFormat: 'dd/MM/yyyy',
        },
      },
    },
    { name: 'startTime', type: 'text', required: true },
    { name: 'endTime', type: 'text', required: true },
    { name: 'breakMinutes', type: 'number', required: true, min: 0 },
    {
      name: 'totalMinutes',
      type: 'number',
      required: true,
      min: 0,
      access: {
        create: serverOwnedField,
        update: serverOwnedField,
      },
    },
    {
      name: 'details',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'client', type: 'text', required: true },
        { name: 'minutes', type: 'number', required: true, min: 1 },
      ],
    },
    {
      name: 'dayDetail',
      type: 'textarea',
    },
  ],
  timestamps: true,
  versions: false,
}
