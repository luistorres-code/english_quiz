import { useEffect, useState } from 'react'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined

function englishVoice() {
  const voices = synth?.getVoices() ?? []
  const en = voices.filter((v) => v.lang?.toLowerCase().replace('_', '-').startsWith('en'))
  return en.find((v) => /en-us/i.test(v.lang.replace('_', '-')) && v.localService) ?? en.find((v) => /en-us/i.test(v.lang.replace('_', '-'))) ?? en[0]
}

export function useEnglishVoice() {
  const [ok, setOk] = useState(() => Boolean(englishVoice()))
  useEffect(() => {
    if (!synth || ok) return
    const update = () => setOk(Boolean(englishVoice()))
    synth.addEventListener?.('voiceschanged', update)
    update()
    return () => synth.removeEventListener?.('voiceschanged', update)
  }, [ok])
  return ok
}

export function hasEnglishVoice() {
  return Boolean(englishVoice())
}

export function speak(text, rate = 0.9) {
  if (!synth || !text) return
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.voice = englishVoice() ?? null
  u.rate = rate
  synth.speak(u)
}
