import { describe, expect, it } from 'vitest'
import { checkAnswer, checkEnglish, diffRange } from './answer'

describe('checkEnglish', () => {
  it('ignora mayúsculas, espacios y puntuación final', () => {
    expect(checkEnglish('  She  HAS lived here.', ['she has lived here']).result).toBe('correct')
  })

  it('acepta contracciones en ambos sentidos', () => {
    expect(checkEnglish("I don't know", ['I do not know']).result).toBe('correct')
    expect(checkEnglish('I am tired', ["I'm tired"]).result).toBe('correct')
    expect(checkEnglish("She can't swim", ['She cannot swim']).result).toBe('correct')
    expect(checkEnglish("He won't come", ['He will not come']).result).toBe('correct')
    expect(checkEnglish('can not', ['cannot']).result).toBe('correct')
  })

  it("'d vale por had o would", () => {
    expect(checkEnglish("I'd gone", ['I had gone']).result).toBe('correct')
    expect(checkEnglish("I'd go", ['I would go']).result).toBe('correct')
  })

  it("'s tras pronombre vale por is o has, pero no toca posesivos", () => {
    expect(checkEnglish("she's been there", ['she has been there']).result).toBe('correct')
    expect(checkEnglish("it's raining", ['it is raining']).result).toBe('correct')
    expect(checkEnglish("John is car", ["John's car"]).result).toBe('wrong')
  })

  it('acepta apóstrofos curvos', () => {
    expect(checkEnglish('I’ve finished', ["I've finished"]).result).toBe('correct')
  })

  it('en modo estricto una letra cuenta', () => {
    expect(checkEnglish('goes', ['go']).result).toBe('wrong')
    expect(checkEnglish('want', ['went']).result).toBe('wrong')
  })

  it('en modo flexible acepta casi correctas y quita artículos', () => {
    expect(checkEnglish('supermarkt', ['supermarket'], { loose: true }).result).toBe('close')
    expect(checkEnglish('the airport', ['airport'], { loose: true }).result).toBe('correct')
    expect(checkEnglish('to run', ['run'], { loose: true }).result).toBe('correct')
  })

  it('separa alternativas con barra solo si se pide', () => {
    expect(checkEnglish('were', ['was/were']).result).toBe('correct')
    expect(checkEnglish('were', ['was/were'], { split: false }).result).toBe('wrong')
  })

  it('reconoce errores conocidos', () => {
    const r = checkEnglish('goed', ['went'], { errors: ['goed'] })
    expect(r).toMatchObject({ result: 'wrong', known: true, match: 'went' })
  })

  it('respuesta vacía es incorrecta', () => {
    expect(checkEnglish('   ', ['go']).result).toBe('wrong')
  })
})

describe('checkAnswer (español)', () => {
  it('ignora acentos, artículos y ser/estar', () => {
    expect(checkAnswer('el medico', ['médico']).result).toBe('correct')
    expect(checkAnswer('cansado', ['estar cansado']).result).toBe('correct')
  })

  it('acepta cada parte de una barra', () => {
    expect(checkAnswer('maestra', ['maestro/maestra']).result).toBe('correct')
  })
})

describe('diffRange', () => {
  it('marca solo lo que difiere en lo que escribiste', () => {
    expect(diffRange('brought', 'bringed')).toEqual({ start: 2, end: 7 })
    expect(diffRange('gone', 'goen')).toEqual({ start: 2, end: 4 })
    expect(diffRange('went', 'Went')).toEqual({ start: 4, end: 4 })
    expect(diffRange('kitchen', 'kichen')).toEqual({ start: 2, end: 2 })
    expect(diffRange('dog', 'cat')).toEqual({ start: 0, end: 3 })
  })
})
