export const EMPLOYEE_NAMES = [
  'Alexis',
  'Anthony',
  'Cédric',
  'Corentin',
  'Loïc',
  'Mathis',
  'Maxence',
  'Stéphane',
  'Tom',
  'Tristan',
] as const

export type EmployeeName = (typeof EMPLOYEE_NAMES)[number]

export function normalizeEmployeeName(value: string) {
  return value
    .trim()
    .toLocaleLowerCase('fr')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}
