import { useEffect, useState } from 'react'
import { chooseVoice, rankVoices } from './voices'
import { getState } from './storage'
import { touchClock } from './clock'

const LANG = 'en-US'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined

const allVoices = () => synth?.getVoices() ?? []

function englishVoice() {
  return chooseVoice(allVoices(), LANG, getState().settings.voz)
}

function useVoicesChanged(read) {
  const [value, setValue] = useState(read)
  useEffect(() => {
    if (!synth) return
    const update = () => setValue(read())
    synth.addEventListener?.('voiceschanged', update)
    update()
    return () => synth.removeEventListener?.('voiceschanged', update)
  }, [])
  return value
}

export function useEnglishVoice() {
  return useVoicesChanged(() => Boolean(englishVoice()))
}

export function useEnglishVoices() {
  return useVoicesChanged(() => rankVoices(allVoices(), LANG))
}

export function hasEnglishVoice() {
  return Boolean(englishVoice())
}

export function speak(text, rate = 0.9, voice) {
  if (!synth || !text) return
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = LANG
  u.voice = voice ?? englishVoice() ?? null
  u.rate = rate
  u.onend = touchClock
  touchClock()
  synth.speak(u)
}
