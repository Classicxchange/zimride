import type { ThemeId } from './themes'

export interface CityInfo {
  tagline: string
  mood: string
}

// Menu copy for every course.
export const CITY_INFO: Record<ThemeId, CityInfo> = {
  harbor: { mood: 'Daylight', tagline: 'A four-lane coast highway under a blazing sun. Weave through trucks and race past the port cranes.' },
  alps: { mood: 'Sunset', tagline: 'A closed mountain circuit at golden hour. Fast, flowing and fenced in, with no traffic to hide behind.' },
  tokyo: { mood: 'Night · Rain', tagline: 'Neon-slick streets and tight S-bends in the rain. Every corner arrives early.' },
  canyon: { mood: 'Golden hour', tagline: 'Red rock mesas, huge crests and wide desert bends. Keep your foot in and trust the road.' },
  tropic: { mood: 'Daylight', tagline: 'Turquoise water, palm headlands and a sweeping coast road with a long climb.' },
  reykjavik: { mood: 'Night · Snow', tagline: 'Aurora skies over a frozen ring road. Quiet, cold and quick.' },
  autumn: { mood: 'Golden hour', tagline: 'A curling forest road through falling leaves. Small hills, big rhythm.' },
  paris: { mood: 'Twilight', tagline: 'Twilight boulevards with gentle, flowing bends. Smooth lines win here.' },
  dubai: { mood: 'Sunset', tagline: 'Skyscraper sunset, long straights and giant crests that launch you skyward.' },
  newyork: { mood: 'Dawn', tagline: 'Dawn avenues broken up by hard corners. Brake late, then go.' },
}
