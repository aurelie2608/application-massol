import type { Access, CollectionConfig, FieldAccess } from 'payload'

const isAppUser = (user: unknown): user is { collection: 'users'; id: string; role?: string } =>
  Boolean(
    user &&
      typeof user === 'object' &&
      'collection' in user &&
      (user as { collection?: string }).collection === 'users',
  )

const isAdministrator = (user: unknown) =>
  isAppUser(user) && user.role === 'administrator'

const selfOrAdministrator: Access = ({ req, id }) => {
  if (!isAppUser(req.user)) return false
  return isAdministrator(req.user) || req.user.id === id
}

const protectedAccountField: FieldAccess = ({ req }) =>
  isAdministrator(req.user) || req.context.allowInitialPasswordChange === true

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Employé',
    plural: 'Employés',
  },
  admin: {
    hidden: true,
    useAsTitle: 'name',
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 12 * 60 * 60,
  },
  access: {
    admin: () => false,
    create: () => false,
    delete: () => false,
    read: selfOrAdministrator,
    update: selfOrAdministrator,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: {
        update: ({ req }) => isAdministrator(req.user),
      },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'employee',
      saveToJWT: true,
      options: [
        { label: 'Employé', value: 'employee' },
        { label: 'Administrateur', value: 'administrator' },
      ],
      access: {
        update: ({ req }) => isAdministrator(req.user),
      },
    },
    {
      name: 'mustChangePassword',
      type: 'checkbox',
      required: true,
      defaultValue: true,
      saveToJWT: true,
      access: {
        update: protectedAccountField,
      },
    },
  ],
  versions: false,
}
