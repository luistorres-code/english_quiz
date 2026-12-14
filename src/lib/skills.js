export const SKILLS = [
  { key: 'escuchar', label: 'Escuchar' },
  { key: 'leer', label: 'Leer' },
  { key: 'escribir', label: 'Escribir' },
]

const SKILL_OF_MODE = { escuchar: 'escuchar', reconocer: 'leer', escribir: 'escribir' }

export function skillOfMode(mode) {
  return SKILL_OF_MODE[mode] ?? null
}

export function addPass(skills, id, skill) {
  if (!skill || skills[id]?.[skill]) return skills
  return { ...skills, [id]: { ...skills[id], [skill]: true } }
}

export function skillSummary(items, skills) {
  return Object.fromEntries(SKILLS.map(({ key }) => [key, items.filter((i) => skills[i.id]?.[key]).length]))
}
