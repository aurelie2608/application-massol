import type { Access, CollectionConfig, FieldAccess } from 'payload'

const isPayloadAdmin = (user: unknown): boolean =>
  Boolean(
    user &&
      typeof user === 'object' &&
      'collection' in user &&
      (user as { collection?: string }).collection === 'admins',
  )

const isAppUser = (user: unknown): user is { collection: 'users'; id: string; role?: string } =>
  Boolean(
    user &&
      typeof user === 'object' &&
      'collection' in user &&
      (user as { collection?: string }).collection === 'users',
  )

const isAdministrator = (user: unknown) =>
  isPayloadAdmin(user) || (isAppUser(user) && user.role === 'administrator')

const selfOrAdministrator: Access = ({ req, id }) => {
  if (isPayloadAdmin(req.user)) return true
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
    hidden: false,
    useAsTitle: 'name',
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 12 * 60 * 60,
  },
  access: {
    admin: ({ req }) => isPayloadAdmin(req.user),
    create: ({ req }) => isPayloadAdmin(req.user),
    delete: ({ req }) => isPayloadAdmin(req.user),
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
