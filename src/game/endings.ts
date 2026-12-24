import { game } from './state'

export interface EndingDef {
  id: string
  name: string
  desc: string
}

export const ENDINGS: EndingDef[] = [
  { id: 'offer_signed', name: 'Offer Signed', desc: 'Passed the technical interview and signed the offer.' },
  { id: 'home_chef', name: 'Home Chef', desc: 'Cooked at home at least twice with the pressure cooker.' },
  { id: 'well_connected', name: 'Well Connected', desc: 'Reached 3 or more Network connections.' },
  { id: 'sharp_mind', name: 'Sharp Mind', desc: 'Reached 8 or more DSA skill.' },
  { id: 'almost_there', name: 'Almost There', desc: 'Missed the offer the first time. Round two is coming.' },
]

/** Unlocks the endings earned this run and returns the ids newly unlocked. */
export function resolveEnding(win: boolean): string[] {
  const s = game.get()
  const earned: string[] = []
  if (win) {
    earned.push('offer_signed')
    if (Number(s.flags.cookCount ?? 0) >= 2) earned.push('home_chef')
    if (s.network >= 3) earned.push('well_connected')
    if (s.dsa >= 8) earned.push('sharp_mind')
  } else {
    earned.push('almost_there')
  }
  return earned.filter((id) => game.unlockEnding(id))
}
