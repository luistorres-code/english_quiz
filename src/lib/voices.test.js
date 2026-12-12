import { describe, expect, it } from 'vitest'
import { chooseVoice, rankVoices, voiceQuality } from './voices'

const v = (name, voiceURI, lang = 'en-US', localService = true) => ({ name, voiceURI, lang, localService })

const ios = [
  v('Albert', 'com.apple.speech.synthesis.voice.Albert'),
  v('Rocko (inglés (EE. UU.))', 'com.apple.eloquence.en-US.Rocko'),
  v('Samantha', 'com.apple.voice.compact.en-US.Samantha'),
  v('Daniel', 'com.apple.voice.compact.en-GB.Daniel', 'en-GB'),
  v('Ava (Superior)', 'com.apple.voice.enhanced.en-US.Ava'),
  v('Yuna', 'com.apple.voice.compact.ko-KR.Yuna', 'ko-KR'),
]

describe('voiceQuality', () => {
  it('reconoce las voces de novedad y Eloquence como robóticas', () => {
    expect(voiceQuality(ios[0])).toBe('robotica')
    expect(voiceQuality(ios[1])).toBe('robotica')
    expect(voiceQuality(v('Zarvox', 'Zarvox'))).toBe('robotica')
    expect(voiceQuality(ios[2])).toBe('basica')
    expect(voiceQuality(ios[4])).toBe('superior')
    expect(voiceQuality(v('Zoe', 'com.apple.voice.premium.en-US.Zoe'))).toBe('premium')
  })
})

describe('rankVoices', () => {
  it('la descargada primero, en-US antes que otras variantes de la misma calidad, robóticas al final', () => {
    expect(rankVoices(ios, 'en-US').map((x) => x.name)).toEqual(['Ava (Superior)', 'Samantha', 'Daniel', 'Albert', 'Rocko (inglés (EE. UU.))'])
  })
})

describe('chooseVoice', () => {
  it('respeta la elegida si existe; si no, la mejor', () => {
    expect(chooseVoice(ios, 'en-US', 'com.apple.voice.compact.en-GB.Daniel').name).toBe('Daniel')
    expect(chooseVoice(ios, 'en-US', 'ya-no-existe').name).toBe('Ava (Superior)')
  })
})
