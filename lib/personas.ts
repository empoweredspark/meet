// Practice calls (3 Dec 2026): the AI pretend-clients Josh can rehearse with.
// The same ids live in empoweredspark/wd-agent (personas.py), which holds the full character for each one.

export type PersonaId = 'salon' | 'contractor' | 'insta-shop' | 'nervous' | 'price-shopper';
export type Difficulty = 'easy' | 'normal' | 'tough';

export const PERSONAS: { id: PersonaId; name: string; business: string; blurb: string }[] = [
  { id: 'salon', name: 'Dana', business: 'Salon owner', blurb: 'Busy salon, never had a real website. Books everything by text.' },
  { id: 'contractor', name: 'Mike', business: 'Contractor', blurb: 'Only answers the phone. Thinks word of mouth is enough.' },
  { id: 'insta-shop', name: 'Priya', business: 'Instagram shop', blurb: 'Sells through DMs, wants a real online store.' },
  { id: 'nervous', name: 'Linda', business: 'Long-time shop owner', blurb: 'Older owner, scared of tech, worried about being taken for a ride.' },
  { id: 'price-shopper', name: 'Kyle', business: 'Price shopper', blurb: 'Comparing you with Wix. Wants the cheapest option.' },
];

export const DIFFICULTIES: { id: Difficulty; label: string; hint: string }[] = [
  { id: 'easy', label: 'EASY', hint: 'Friendly, opens up fast' },
  { id: 'normal', label: 'NORMAL', hint: 'A real owner: some pushback' },
  { id: 'tough', label: 'TOUGH', hint: 'Sceptical, short answers, hard objections' },
];

export const isPersona = (v: unknown): v is PersonaId => PERSONAS.some((p) => p.id === v);
export const isDifficulty = (v: unknown): v is Difficulty => DIFFICULTIES.some((d) => d.id === v);
export const isPracticeRoom = (room: string) => /^josh-x-practice-/.test(room);

/** Participant attribute the practice agent sets. While it's in the room, Josh's browser stops sending its own lines. */
export const PRACTICE_ATTR = 'wd_practice';
export const AGENT_NAME = 'wd-practice-client';
