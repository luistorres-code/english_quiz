const ES_ARTICLE = /^(el|la|los|las|un|una|unos|unas|lo)\s+/
const ES_COPULA = /^(ser|estar)\s+(?=\S)/
const EN_ARTICLE = /^(the|a|an|to)\s+(?=\S)/

const PRONOUNS_S = new Set(['he', 'she', 'it', 'that', 'what', 'where', 'who', 'there', 'here', 'how', 'this', 'when', 'why', 'everything', 'nothing', 'someone', 'everyone'])

const FIXED = [
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bcan not\b/g, 'cannot'],
  [/\bain't\b/g, 'am not'],
  [/\blet's\b/g, 'let us'],
  [/n't\b/g, ' not'],
  [/'m\b/g, ' am'],
  [/'re\b/g, ' are'],
  [/'ve\b/g, ' have'],
  [/'ll\b/g, ' will'],
]

export function distance(a, b) {
  if (a === b) return 0
  const m = a.length
  const n = b.length
  if (!m) return n
  if (!n) return m
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[n]
}

export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[¿?¡!.,;:"'«»“”‘’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(ES_ARTICLE, '')
    .replace(ES_COPULA, '')
    .trim()
}

function baseEn(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[.!?,;:"]/g, ' ')
    .replace(/(^|\s)'+|'+(\s|$)/g, ' ')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
}

function expand(text) {
  let s = text
  for (const [re, to] of FIXED) s = s.replace(re, to)
  let forms = [s]
  forms = forms.flatMap((f) => (/\b\w+'d\b/.test(f) ? [f.replace(/'d\b/g, ' had'), f.replace(/'d\b/g, ' would')] : [f]))
  forms = forms.flatMap((f) => {
    if (!/\b\w+'s\b/.test(f)) return [f]
    const swap = (to) => f.replace(/\b(\w+)'s\b/g, (m, w) => (PRONOUNS_S.has(w) ? `${w} ${to}` : m))
    return [...new Set([f, swap('is'), swap('has')])]
  })
  return forms.map((f) => f.replace(/\s+/g, ' ').trim())
}

export function canonical(text, { loose = false } = {}) {
  const forms = expand(baseEn(text))
  return loose ? [...new Set([...forms, ...forms.map((f) => f.replace(EN_ARTICLE, ''))])] : forms
}

export function acceptedAnswers(list) {
  return (Array.isArray(list) ? list : [list]).flatMap((e) => String(e).split('/')).map((s) => s.trim()).filter(Boolean)
}

function matches(given, target, loose) {
  const a = canonical(given, { loose })
  const b = new Set(canonical(target, { loose }))
  return a.some((f) => b.has(f))
}

export function checkEnglish(input, answers, { loose = false, split = true, errors = [] } = {}) {
  const given = baseEn(input)
  if (!given) return { result: 'wrong' }
  const targets = split ? acceptedAnswers(answers) : (Array.isArray(answers) ? answers : [answers]).map(String)
  const exact = targets.find((t) => matches(input, t, loose))
  if (exact) return { result: 'correct', match: exact }
  if (errors.some((e) => matches(input, e, false))) return { result: 'wrong', known: true, match: targets[0] }
  if (loose) {
    const close = targets.find((t) => {
      const c = canonical(t, { loose })[0]
      return c.length >= 5 && canonical(input, { loose }).some((g) => distance(c, g) <= 1)
    })
    if (close) return { result: 'close', match: close }
  }
  return { result: 'wrong', match: targets[0] }
}

export function checkAnswer(input, es) {
  const given = normalize(input)
  if (!given) return { result: 'wrong' }
  const targets = acceptedAnswers(es).map((raw) => ({ raw, norm: normalize(raw) }))
  const exact = targets.find((t) => t.norm === given)
  if (exact) return { result: 'correct', match: exact.raw }
  const close = targets.find((t) => t.norm.length >= 5 && distance(t.norm, given) <= 1)
  if (close) return { result: 'close', match: close.raw }
  return { result: 'wrong' }
}

export function diffRange(expected, given) {
  const t = [...String(expected ?? '').toLowerCase()]
  const g = [...String(given ?? '').toLowerCase()]
  let start = 0
  while (start < g.length && start < t.length && g[start] === t[start]) start++
  let end = 0
  while (end < g.length - start && end < t.length - start && g[g.length - 1 - end] === t[t.length - 1 - end]) end++
  return { start, end: Math.max(start, g.length - end) }
}
