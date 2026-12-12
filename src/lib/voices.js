const ROBOTIC_NAMES =
  /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|abuela|abuelo|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph)\b/i

const normLang = (v) => (v.lang ?? '').toLowerCase().replace('_', '-')

export function voiceQuality(v) {
  const id = `${v.voiceURI ?? ''} ${v.name ?? ''}`
  if (/eloquence|speech\.synthesis\.voice/i.test(v.voiceURI ?? '') || ROBOTIC_NAMES.test(v.name ?? '')) return 'robotica'
  if (/premium/i.test(id)) return 'premium'
  if (/enhanced|superior|mejorad|natural|neural|google/i.test(id)) return 'superior'
  return 'basica'
}

const SCORE = { premium: 3, superior: 2, basica: 1, robotica: 0 }

export const QUALITY_LABEL = { premium: 'Premium', superior: 'Superior', basica: 'Básica', robotica: 'Robótica' }

export function rankVoices(voices, lang) {
  const exact = lang.toLowerCase()
  const prefix = exact.split('-')[0]
  const score = (v) => SCORE[voiceQuality(v)] * 10 + (normLang(v) === exact ? 2 : 0) + (v.localService ? 1 : 0)
  return voices
    .filter((v) => normLang(v).startsWith(prefix))
    .map((v, i) => ({ v, i, s: score(v) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.v)
}

export function chooseVoice(voices, lang, preferredURI) {
  const ranked = rankVoices(voices, lang)
  return ranked.find((v) => v.voiceURI === preferredURI) ?? ranked[0]
}
