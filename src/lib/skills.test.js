import { describe, expect, it } from 'vitest'
import { addPass, skillOfMode, skillSummary } from './skills'

describe('skillOfMode', () => {
  it('traduce el modo del servidor a una habilidad', () => {
    expect(skillOfMode('escribir')).toBe('escribir')
    expect(skillOfMode('escuchar')).toBe('escuchar')
    expect(skillOfMode('reconocer')).toBe('leer')
    expect(skillOfMode('producir')).toBe(null)
  })
})

describe('addPass', () => {
  it('marca una vez y no copia si ya estaba', () => {
    const a = addPass({}, 'x', 'leer')
    expect(a).toEqual({ x: { leer: true } })
    expect(addPass(a, 'x', 'leer')).toBe(a)
    expect(addPass(a, 'x', 'escribir')).toEqual({ x: { leer: true, escribir: true } })
    expect(addPass(a, 'x', null)).toBe(a)
  })
})

describe('skillSummary', () => {
  it('cuenta tarjetas por habilidad', () => {
    const items = [{ id: 'x' }, { id: 'y' }, { id: 'z' }]
    const skills = { x: { leer: true, escribir: true }, y: { leer: true }, w: { leer: true } }
    expect(skillSummary(items, skills)).toEqual({ escuchar: 0, leer: 2, escribir: 1 })
  })
})
