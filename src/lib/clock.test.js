import { describe, expect, it } from 'vitest'
import { createClock, IDLE_MS } from './clock'

function setup({ visible = true } = {}) {
  let t = 0
  const flushed = []
  const view = { visible }
  const clock = createClock({ now: () => t, visible: () => view.visible, onFlush: (s) => flushed.push(s) })
  const run = (ms) => {
    for (let i = 0; i < ms / 1000; i++) {
      t += 1000
      clock.tick()
    }
  }
  return { clock, flushed, run, view, total: () => flushed.reduce((a, b) => a + b, 0) }
}

describe('reloj de estudio', () => {
  it('cuenta mientras hay interacción reciente', () => {
    const { clock, run, total } = setup()
    clock.touch()
    clock.tick()
    run(30_000)
    clock.flush()
    expect(total()).toBe(30)
  })

  it('se detiene tras 60 s sin tocar nada', () => {
    const { clock, run, total } = setup()
    clock.touch()
    clock.tick()
    run(5 * 60_000)
    clock.flush()
    expect(total()).toBe(IDLE_MS / 1000 - 1)
  })

  it('no cuenta con la página oculta', () => {
    const { clock, run, view, total } = setup()
    clock.touch()
    clock.tick()
    run(10_000)
    view.visible = false
    clock.touch()
    run(20_000)
    clock.flush()
    expect(total()).toBe(10)
  })

  it('un salto largo entre ticks (pantalla dormida) no se suma completo', () => {
    let t = 0
    const flushed = []
    const clock = createClock({ now: () => t, onFlush: (s) => flushed.push(s) })
    clock.touch()
    clock.tick()
    t += 30_000
    clock.flush()
    expect(flushed).toEqual([2])
  })

  it('guarda el resto de segundos para el siguiente flush', () => {
    let t = 0
    const flushed = []
    const clock = createClock({ now: () => t, onFlush: (s) => flushed.push(s) })
    clock.touch()
    clock.tick()
    t += 1500
    clock.flush()
    t += 1500
    clock.touch()
    clock.flush()
    expect(flushed).toEqual([1, 2])
  })
})
