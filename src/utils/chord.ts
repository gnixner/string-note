const NOTE_TO_SEMITONE: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  F: 5,
  'E#': 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  Cb: 11,
}

const SEMITONE_TO_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

const normalizeNoteToken = (input: string): string | null => {
  const trimmed = input.trim()
  const match = trimmed.match(/^([A-Ga-g])([#b]?)/)
  if (!match) {
    return null
  }

  const root = (match[1] ?? '').toUpperCase()
  const accidental = match[2] ?? ''
  const note = `${root}${accidental}`
  return NOTE_TO_SEMITONE[note] === undefined ? null : note
}

const getSemitone = (input: string): number | null => {
  const note = normalizeNoteToken(input)
  if (!note) {
    return null
  }

  return NOTE_TO_SEMITONE[note] ?? null
}

const transposeNote = (note: string, delta: number): string | null => {
  const semitone = getSemitone(note)
  if (semitone === null) {
    return null
  }

  const normalized = ((semitone + delta) % 12 + 12) % 12
  return SEMITONE_TO_SHARP[normalized] ?? null
}

const transposeChordPart = (input: string, delta: number): string => {
  const match = input.match(/^([A-Ga-g])([#b]?)(.*)$/)
  if (!match) {
    return input
  }

  const root = (match[1] ?? '').toUpperCase()
  const accidental = match[2] ?? ''
  const suffix = match[3] ?? ''
  const nextRoot = transposeNote(`${root}${accidental}`, delta)
  if (!nextRoot) {
    return input
  }

  return `${nextRoot}${suffix}`
}

export const parseKeyToSemitone = (key: string): number | null => {
  const normalized = key.replace(/\s+/g, '').replace(/调$/u, '')
  return getSemitone(normalized)
}

export const getTransposeDelta = (fromKey: string, toKey: string): number | null => {
  const from = parseKeyToSemitone(fromKey)
  const to = parseKeyToSemitone(toKey)
  if (from === null || to === null) {
    return null
  }

  return ((to - from) % 12 + 12) % 12
}

export const transposeChordName = (chord: string, delta: number): string => {
  const source = chord.trim()
  if (!source || delta % 12 === 0) {
    return chord
  }

  const [main, bass] = source.split('/', 2)
  const nextMain = transposeChordPart(main ?? '', delta)
  if (!bass) {
    return nextMain
  }

  const nextBass = transposeChordPart(bass, delta)
  return `${nextMain}/${nextBass}`
}
