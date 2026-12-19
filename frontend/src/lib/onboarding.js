export function getNextOnboardingStep({ profile, doshas, dharma }) {
  if (!profile) return '/profile'
  if (!doshas?.dominant_dosha) return '/reveal'
  if (!dharma?.archetype && !dharma?.purpose_statement) return '/dharma'
  return '/readings'
}

export function buildRevealBlurb({ numerology, astrology, human_design, humanDesign, sidereal_sun, tropical_sun }) {
  const hd = human_design || humanDesign || {}
  const num = numerology || {}
  const placements = typeof astrology?.placements === 'string'
    ? JSON.parse(astrology.placements)
    : (astrology?.placements || [])

  const sunPlacement = Array.isArray(placements)
    ? placements.find((p) => (p.body || '').toLowerCase() === 'sun')
    : null

  const tropical = tropical_sun || sunPlacement?.sign || 'Unknown'
  const sidereal = sidereal_sun || 'Unknown'
  const type = hd.type || 'Unknown'
  const profile = hd.profile || '—'
  const lp = num.life_path ?? '—'
  const expr = num.expression ?? '—'
  const soul = num.soul_urge ?? '—'

  return `You are a Life Path ${lp} with Expression ${expr} and Soul Urge ${soul}. In the tropical zodiac your Sun is in ${tropical}; in the sidereal (Jyotish) zodiac it is in ${sidereal}. Your Human Design type is ${type} (Profile ${profile}). Now let's determine your Ayurvedic Dosha.`
}
