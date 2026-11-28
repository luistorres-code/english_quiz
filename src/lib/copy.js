export const COPY = {
  correct: ['¡Eso! Nailed it.', 'Exacto. Well done!', 'Así mero. Spot on.', 'Perfect — perfecto.', 'Great! Vas volando.'],
  close: ['Casi perfecto. So close!', 'Bien, pero revisa la ortografía.', 'Por una letra. Almost!'],
  wrong: ['Not quite… casi.', 'No pasa nada. No worries.', 'A la próxima. Next time!', 'Oops! Esta regresa en un rato.'],
  end: ['Good job — buen trabajo.', 'One step at a time. Un paso más.', 'Tu cerebro te lo agradece. Awesome!', 'Well done. Mañana más.'],
  empty: ['Nada pendiente por ahora.', 'Todo al día. Take a break.'],
}

export function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

export function greeting(now = new Date()) {
  const h = now.getHours()
  if (h < 12) return 'Good morning'
  if (h < 19) return 'Good afternoon'
  return 'Good evening'
}
