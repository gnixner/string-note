import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getTransposeDelta, parseKeyToSemitone, transposeChordName } from '../utils/chord'
import type {
  ChordLyricBlock,
  ChordLyricLine,
  EditorSchemaVersion,
  EditorSelection,
  PositionedChord,
  RhythmBar,
  RhythmLyricBlock,
  RhythmSlot,
  SectionType,
  SongDocument,
  SongMeta,
  SongSection,
  TabBar,
  TabBlock,
  TabString,
} from '../types'

const STORAGE_KEY = 'string-note:editor-state'
const CURRENT_SCHEMA_VERSION: EditorSchemaVersion = 2

type PersistedEditorState = {
  document: SongDocument
  selection: EditorSelection
}

type LegacyChordTokenV1 = {
  id?: unknown
  lyric?: unknown
  chord?: unknown
}

type LegacyChordLyricLineV1 = {
  id?: unknown
  tokens?: unknown
}

type LegacyChordLyricBlockV1 = {
  id?: unknown
  kind: 'chord-lyric'
  lines?: unknown
}

type LegacySectionBlockV1 = LegacyChordLyricBlockV1 | TabBlock

type LegacySongSectionV1 = {
  id?: unknown
  type?: unknown
  title?: unknown
  blocks?: unknown
}

type LegacySongDocumentV1 = Omit<SongDocument, 'version' | 'sections'> & {
  version: 1
  sections: LegacySongSectionV1[]
}

type PersistedEditorStateV1 = {
  document: LegacySongDocumentV1
  selection: unknown
}

const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

const createNowIso = (): string => new Date().toISOString()

const createDefaultTabStrings = (): [TabString, TabString, TabString, TabString, TabString, TabString] => [
  { id: createId(), stringNumber: 1, notes: [] },
  { id: createId(), stringNumber: 2, notes: [] },
  { id: createId(), stringNumber: 3, notes: [] },
  { id: createId(), stringNumber: 4, notes: [] },
  { id: createId(), stringNumber: 5, notes: [] },
  { id: createId(), stringNumber: 6, notes: [] },
]

const createDefaultTabBar = (): TabBar => ({
  id: createId(),
  beatsPerBar: 4,
  subdivision: 4,
  strings: createDefaultTabStrings(),
})

const createDefaultRhythmSlots = (beatsPerBar = 4, subdivision = 4): RhythmSlot[] => {
  const totalSlots = Math.max(1, Math.floor(beatsPerBar) * Math.floor(subdivision))
  return Array.from({ length: totalSlots }, (_, index): RhythmSlot => ({
    id: createId(),
    index,
    chord: '',
    lyric: '',
  }))
}

const createDefaultRhythmBar = (beatsPerBar = 4, subdivision = 4): RhythmBar => ({
  id: createId(),
  beatsPerBar,
  subdivision,
  strings: createDefaultTabStrings(),
  slots: createDefaultRhythmSlots(beatsPerBar, subdivision),
})

const createDefaultSongMeta = (): SongMeta => ({
  id: createId(),
  title: 'Untitled Song',
  artist: 'Unknown Artist',
  key: '',
  capo: null,
  timeSignature: {
    beatsPerBar: 4,
    beatUnit: 4,
  },
  tuning: ['E', 'A', 'D', 'G', 'B', 'E'],
})

const createDefaultChordLyricLine = (): ChordLyricLine => ({
  id: createId(),
  lyrics: '',
  chords: [],
})

export const createDefaultDocument = (): SongDocument => {
  const now = createNowIso()

  return {
    id: createId(),
    version: CURRENT_SCHEMA_VERSION,
    meta: createDefaultSongMeta(),
    sections: [],
    createdAt: now,
    updatedAt: now,
  }
}

// Runtime V2 payload guard for localStorage/import replacement.
const isCompatibleDocumentV2 = (value: unknown): value is SongDocument => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<SongDocument>

  return (
    candidate.version === CURRENT_SCHEMA_VERSION &&
    typeof candidate.id === 'string' &&
    !!candidate.meta &&
    Array.isArray(candidate.sections)
  )
}

// Legacy payload guard used by v1 -> v2 migration.
const isCompatibleDocumentV1 = (value: unknown): value is LegacySongDocumentV1 => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<LegacySongDocumentV1>
  return candidate.version === 1 && typeof candidate.id === 'string' && !!candidate.meta && Array.isArray(candidate.sections)
}

const isPersistedEditorStateV2 = (value: unknown): value is PersistedEditorState => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<PersistedEditorState>
  return isCompatibleDocumentV2(candidate.document) && !!candidate.selection
}

const isPersistedEditorStateV1 = (value: unknown): value is PersistedEditorStateV1 => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<PersistedEditorStateV1>
  return isCompatibleDocumentV1(candidate.document) && !!candidate.selection
}

const clampPosition = (position: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, position))
}

const toFiniteInteger = (value: number, fallback: number): number => {
  if (!Number.isFinite(value)) {
    return fallback
  }

  return Math.floor(value)
}

const findNearestAvailablePosition = (
  usedPositions: Set<number>,
  desiredPosition: number,
  maxPosition: number,
): number | null => {
  if (!usedPositions.has(desiredPosition)) {
    return desiredPosition
  }

  for (let offset = 1; offset <= maxPosition; offset += 1) {
    const right = desiredPosition + offset
    if (right <= maxPosition && !usedPositions.has(right)) {
      return right
    }

    const left = desiredPosition - offset
    if (left >= 0 && !usedPositions.has(left)) {
      return left
    }
  }

  return null
}

const normalizePositionedChordsForMigration = (chords: PositionedChord[], lyricsLength: number): PositionedChord[] => {
  const usedPositions = new Set<number>()
  const sorted = [...chords].sort((a, b) => a.position - b.position)
  const normalized: PositionedChord[] = []

  for (const chord of sorted) {
    const chordText = chord.chord.trim()
    if (!chordText) {
      continue
    }

    const nextPosition = clampPosition(toFiniteInteger(chord.position, 0), 0, lyricsLength)
    if (usedPositions.has(nextPosition)) {
      continue
    }

    usedPositions.add(nextPosition)
    normalized.push({
      id: chord.id,
      chord: chordText,
      position: nextPosition,
    })
  }

  return normalized
}

// Runtime normalization keeps unique positions by shifting to nearest free slot.
const normalizePositionedChordsForRuntime = (chords: PositionedChord[], lyricsLength: number): PositionedChord[] => {
  const usedPositions = new Set<number>()
  const sorted = [...chords].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
  const normalized: PositionedChord[] = []

  for (const chord of sorted) {
    const desiredPosition = clampPosition(toFiniteInteger(chord.position, 0), 0, lyricsLength)
    const nextPosition = findNearestAvailablePosition(usedPositions, desiredPosition, lyricsLength)
    if (nextPosition === null) {
      continue
    }

    usedPositions.add(nextPosition)
    normalized.push({
      id: chord.id,
      chord: chord.chord.trim(),
      position: nextPosition,
    })
  }

  return normalized
}

// Convert old token rows into new { lyrics + positioned chords } lines.
const migrateChordLyricLineV1ToV2 = (legacyLine: LegacyChordLyricLineV1): ChordLyricLine => {
  const tokens = Array.isArray(legacyLine.tokens) ? (legacyLine.tokens as LegacyChordTokenV1[]) : []
  let cursor = 0
  let lyrics = ''
  const chords: PositionedChord[] = []

  for (const token of tokens) {
    const lyric = typeof token.lyric === 'string' ? token.lyric : ''
    const chordText = typeof token.chord === 'string' ? token.chord.trim() : ''

    if (chordText) {
      chords.push({
        id: typeof token.id === 'string' ? token.id : createId(),
        chord: chordText,
        position: cursor,
      })
    }

    lyrics += lyric
    cursor += lyric.length
  }

  return {
    id: typeof legacyLine.id === 'string' ? legacyLine.id : createId(),
    lyrics,
    chords: normalizePositionedChordsForMigration(chords, lyrics.length),
  }
}

// Keep selection payload safe when old/invalid shapes are loaded.
const migrateSelectionV1ToV2 = (legacySelection: unknown): EditorSelection => {
  if (!legacySelection || typeof legacySelection !== 'object') {
    return { kind: 'none' }
  }

  const candidate = legacySelection as Partial<EditorSelection>
  if (candidate.kind === 'none') {
    return { kind: 'none' }
  }

  if (candidate.kind === 'meta' && typeof candidate.metaId === 'string') {
    return {
      kind: 'meta',
      metaId: candidate.metaId,
      field: candidate.field,
    }
  }

  if (candidate.kind === 'section' && typeof candidate.sectionId === 'string') {
    return {
      kind: 'section',
      sectionId: candidate.sectionId,
    }
  }

  if (candidate.kind === 'tab-note') {
    if (
      typeof candidate.sectionId === 'string' &&
      typeof candidate.blockId === 'string' &&
      typeof candidate.barId === 'string' &&
      typeof candidate.stringId === 'string' &&
      typeof candidate.noteId === 'string'
    ) {
      return {
        kind: 'tab-note',
        sectionId: candidate.sectionId,
        blockId: candidate.blockId,
        barId: candidate.barId,
        stringId: candidate.stringId,
        noteId: candidate.noteId,
      }
    }

    return { kind: 'none' }
  }

  if (candidate.kind === 'chord-token') {
    return { kind: 'none' }
  }

  return { kind: 'none' }
}

// Document-level migration entry used by hydrate/import fallback.
const migrateDocumentV1ToV2 = (legacyDocument: LegacySongDocumentV1): SongDocument => {
  const fallbackMeta = createDefaultSongMeta()
  const migratedMeta: SongMeta = {
    ...fallbackMeta,
    ...(legacyDocument.meta ?? {}),
    id:
      legacyDocument.meta && typeof legacyDocument.meta.id === 'string'
        ? legacyDocument.meta.id
        : fallbackMeta.id,
    title:
      legacyDocument.meta && typeof legacyDocument.meta.title === 'string'
        ? legacyDocument.meta.title
        : fallbackMeta.title,
    artist:
      legacyDocument.meta && typeof legacyDocument.meta.artist === 'string'
        ? legacyDocument.meta.artist
        : fallbackMeta.artist,
    key:
      legacyDocument.meta && typeof legacyDocument.meta.key === 'string'
        ? legacyDocument.meta.key
        : fallbackMeta.key,
    capo:
      legacyDocument.meta && typeof legacyDocument.meta.capo === 'number' && Number.isFinite(legacyDocument.meta.capo)
        ? Math.max(0, Math.floor(legacyDocument.meta.capo))
        : fallbackMeta.capo,
  }

  const sections = legacyDocument.sections.map((legacySection): SongSection => {
    const legacyBlocks = Array.isArray(legacySection.blocks) ? (legacySection.blocks as LegacySectionBlockV1[]) : []
    const blocks: SongSection['blocks'] = []

    for (const legacyBlock of legacyBlocks) {
      if (!legacyBlock || typeof legacyBlock !== 'object') {
        continue
      }

      if (legacyBlock.kind === 'chord-lyric') {
        const legacyLines = Array.isArray(legacyBlock.lines)
          ? (legacyBlock.lines as LegacyChordLyricLineV1[])
          : []

        blocks.push({
          id: typeof legacyBlock.id === 'string' ? legacyBlock.id : createId(),
          kind: 'chord-lyric',
          lines: legacyLines.map(migrateChordLyricLineV1ToV2),
        })
        continue
      }

      if (legacyBlock.kind === 'tab') {
        blocks.push(legacyBlock as TabBlock)
      }
    }

    return {
      id: typeof legacySection.id === 'string' ? legacySection.id : createId(),
      type: legacySection.type === 'intro' ||
        legacySection.type === 'verse' ||
        legacySection.type === 'chorus' ||
        legacySection.type === 'bridge' ||
        legacySection.type === 'solo' ||
        legacySection.type === 'outro' ||
        legacySection.type === 'custom'
        ? legacySection.type
        : 'custom',
      title: typeof legacySection.title === 'string' ? legacySection.title : 'Untitled Section',
      blocks,
    }
  })

  return {
    id: typeof legacyDocument.id === 'string' ? legacyDocument.id : createId(),
    version: CURRENT_SCHEMA_VERSION,
    meta: migratedMeta,
    sections,
    createdAt: typeof legacyDocument.createdAt === 'string' ? legacyDocument.createdAt : createNowIso(),
    updatedAt: createNowIso(),
  }
}

export const useEditorStore = defineStore('editor', () => {
  const document = ref<SongDocument>(createDefaultDocument())
  const selection = ref<EditorSelection>({ kind: 'none' })

  // Persist both document and editor selection in one payload.
  const persist = (): void => {
    const payload: PersistedEditorState = {
      document: document.value,
      selection: selection.value,
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }

  const hydrate = (): boolean => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return false
    }

    try {
      const parsed = JSON.parse(raw) as unknown
      if (isPersistedEditorStateV2(parsed)) {
        document.value = parsed.document
        selection.value = migrateSelectionV1ToV2(parsed.selection)
        return true
      }

      if (!isPersistedEditorStateV1(parsed)) {
        return false
      }

      document.value = migrateDocumentV1ToV2(parsed.document)
      selection.value = migrateSelectionV1ToV2(parsed.selection)
      persist()
      return true
    } catch {
      // Ignore invalid JSON and keep defaults.
      return false
    }
  }

  // Centralized timestamp update for document mutations.
  const touchDocument = (): void => {
    document.value.updatedAt = createNowIso()
  }

  const resetDocument = (nextDocument?: SongDocument): void => {
    if (nextDocument && isCompatibleDocumentV2(nextDocument)) {
      document.value = nextDocument
    } else {
      document.value = createDefaultDocument()
    }

    selection.value = { kind: 'none' }
    persist()
  }

  const replaceDocumentFromUnknown = (value: unknown): boolean => {
    const candidate =
      value && typeof value === 'object' && 'document' in value
        ? (value as { document: unknown }).document
        : value

    if (isCompatibleDocumentV2(candidate)) {
      document.value = candidate
      selection.value = { kind: 'none' }
      persist()
      return true
    }

    if (isCompatibleDocumentV1(candidate)) {
      document.value = migrateDocumentV1ToV2(candidate)
      selection.value = { kind: 'none' }
      persist()
      return true
    }

    return false
  }

  const updateMeta = (patch: Partial<Omit<SongMeta, 'id'>>): void => {
    document.value.meta = {
      ...document.value.meta,
      ...patch,
    }

    touchDocument()
    persist()
  }

  const selectSelection = (nextSelection: EditorSelection): void => {
    selection.value = nextSelection
    persist()
  }

  const clearSelection = (): void => {
    selection.value = { kind: 'none' }
    persist()
  }

  const addSection = (input?: { type?: SectionType; title?: string }): SongSection => {
    const section: SongSection = {
      id: createId(),
      type: input?.type ?? 'verse',
      title: input?.title ?? 'New Section',
      blocks: [],
    }

    document.value.sections.push(section)
    touchDocument()
    persist()

    return section
  }

  const updateSection = (sectionId: string, patch: Partial<Omit<SongSection, 'id'>>): void => {
    const target = document.value.sections.find((section) => section.id === sectionId)
    if (!target) {
      return
    }

    Object.assign(target, patch)
    touchDocument()
    persist()
  }

  const removeSection = (sectionId: string): void => {
    const nextSections = document.value.sections.filter((section) => section.id !== sectionId)
    if (nextSections.length === document.value.sections.length) {
      return
    }

    document.value.sections = nextSections
    if ('sectionId' in selection.value && selection.value.sectionId === sectionId) {
      selection.value = { kind: 'none' }
    }

    touchDocument()
    persist()
  }

  const removeBlock = (sectionId: string, blockId: string): void => {
    const targetSection = document.value.sections.find((section) => section.id === sectionId)
    if (!targetSection) {
      return
    }

    const nextBlocks = targetSection.blocks.filter((block) => block.id !== blockId)
    if (nextBlocks.length === targetSection.blocks.length) {
      return
    }

    targetSection.blocks = nextBlocks

    if ('blockId' in selection.value && selection.value.blockId === blockId) {
      selection.value = { kind: 'section', sectionId }
    }

    touchDocument()
    persist()
  }

  const addChordLyricBlock = (sectionId: string): ChordLyricBlock | null => {
    const targetSection = document.value.sections.find((section) => section.id === sectionId)
    if (!targetSection) {
      return null
    }

    const block: ChordLyricBlock = {
      id: createId(),
      kind: 'chord-lyric',
      lines: [createDefaultChordLyricLine()],
    }

    targetSection.blocks.push(block)
    touchDocument()
    persist()

    return block
  }

  const findChordLyricBlock = (blockId: string): ChordLyricBlock | null => {
    for (const section of document.value.sections) {
      const block = section.blocks.find((item) => item.id === blockId && item.kind === 'chord-lyric')
      if (block && block.kind === 'chord-lyric') {
        return block
      }
    }

    return null
  }

  // Shared block lookup for tab updates/additions.
  const findTabBlock = (blockId: string): TabBlock | null => {
    for (const section of document.value.sections) {
      const block = section.blocks.find((item) => item.id === blockId && item.kind === 'tab')
      if (block && block.kind === 'tab') {
        return block
      }
    }

    return null
  }

  const findRhythmLyricBlock = (blockId: string): RhythmLyricBlock | null => {
    for (const section of document.value.sections) {
      const block = section.blocks.find((item) => item.id === blockId && item.kind === 'rhythm-lyric')
      if (
        block &&
        block.kind === 'rhythm-lyric' &&
        'beatsPerBar' in block &&
        'subdivision' in block
      ) {
        return block
      }
    }

    return null
  }

  const addChordLyricLine = (blockId: string): ChordLyricLine | null => {
    const block = findChordLyricBlock(blockId)
    if (!block) {
      return null
    }

    const line = createDefaultChordLyricLine()
    block.lines.push(line)
    touchDocument()
    persist()

    return line
  }

  const findChordLyricLine = (blockId: string, lineId: string): ChordLyricLine | null => {
    const block = findChordLyricBlock(blockId)
    if (!block) {
      return null
    }

    const line = block.lines.find((item) => item.id === lineId)
    if (!line) {
      return null
    }

    return line
  }

  const updateChordLyricLyrics = (blockId: string, lineId: string, lyrics: string): void => {
    const line = findChordLyricLine(blockId, lineId)
    if (!line) {
      return
    }

    line.lyrics = lyrics
    line.chords = normalizePositionedChordsForRuntime(line.chords, lyrics.length)
    touchDocument()
    persist()
  }

  const addPositionedChord = (
    blockId: string,
    lineId: string,
    input?: {
      chord?: string
      position?: number
    },
  ): PositionedChord | null => {
    const line = findChordLyricLine(blockId, lineId)
    if (!line) {
      return null
    }

    const desiredPosition = clampPosition(
      toFiniteInteger(input?.position ?? line.lyrics.length, line.lyrics.length),
      0,
      line.lyrics.length,
    )

    const nextChord: PositionedChord = {
      id: createId(),
      chord: (input?.chord ?? '').trim(),
      position: desiredPosition,
    }

    line.chords = normalizePositionedChordsForRuntime([...line.chords, nextChord], line.lyrics.length)
    const addedChord = line.chords.find((item) => item.id === nextChord.id) ?? null

    touchDocument()
    persist()

    return addedChord
  }

  const updatePositionedChord = (
    blockId: string,
    lineId: string,
    chordId: string,
    patch: Partial<Pick<PositionedChord, 'chord' | 'position'>>,
  ): void => {
    const line = findChordLyricLine(blockId, lineId)
    if (!line) {
      return
    }

    const chordIndex = line.chords.findIndex((item) => item.id === chordId)
    if (chordIndex < 0) {
      return
    }

    const currentChord = line.chords[chordIndex]
    if (!currentChord) {
      return
    }

    const updatedChord: PositionedChord = {
      id: currentChord.id,
      chord: typeof patch.chord === 'string' ? patch.chord.trim() : currentChord.chord,
      position:
        typeof patch.position === 'number'
          ? clampPosition(toFiniteInteger(patch.position, currentChord.position), 0, line.lyrics.length)
          : currentChord.position,
    }

    const nextChords = [...line.chords]
    nextChords[chordIndex] = updatedChord
    line.chords = normalizePositionedChordsForRuntime(nextChords, line.lyrics.length)

    touchDocument()
    persist()
  }

  const removePositionedChord = (blockId: string, lineId: string, chordId: string): void => {
    const line = findChordLyricLine(blockId, lineId)
    if (!line) {
      return
    }

    const nextChords = line.chords.filter((item) => item.id !== chordId)
    if (nextChords.length === line.chords.length) {
      return
    }

    line.chords = nextChords
    touchDocument()
    persist()
  }

  const updateTabBar = (
    blockId: string,
    barId: string,
    patch: Partial<Pick<TabBar, 'beatsPerBar' | 'subdivision'>>,
  ): void => {
    const block = findTabBlock(blockId)
    if (!block) {
      return
    }

    const bar = block.bars.find((item) => item.id === barId)
    if (!bar) {
      return
    }

    const nextBeatsPerBar = patch.beatsPerBar ?? bar.beatsPerBar
    const nextSubdivision = patch.subdivision ?? bar.subdivision

    bar.beatsPerBar = nextBeatsPerBar > 0 ? Math.floor(nextBeatsPerBar) : bar.beatsPerBar
    bar.subdivision = nextSubdivision > 0 ? Math.floor(nextSubdivision) : bar.subdivision

    touchDocument()
    persist()
  }

  const updateTabNote = (
    blockId: string,
    barId: string,
    stringId: string,
    columnIndex: number,
    fret: number | null,
  ): void => {
    const block = findTabBlock(blockId)
    if (!block) {
      return
    }

    const bar = block.bars.find((item) => item.id === barId)
    if (!bar) {
      return
    }

    const tabString = bar.strings.find((item) => item.id === stringId)
    if (!tabString) {
      return
    }

    const noteIndex = tabString.notes.findIndex((note) => note.columnIndex === columnIndex)

    // Empty input removes existing note in that slot.
    if (fret === null) {
      if (noteIndex < 0) {
        return
      }

      tabString.notes.splice(noteIndex, 1)
      touchDocument()
      persist()
      return
    }

    // Non-empty input updates or inserts a fret note.
    const sanitizedFret = Math.floor(fret)
    if (sanitizedFret < 0 || sanitizedFret > 24) {
      return
    }

    if (noteIndex >= 0) {
      const note = tabString.notes[noteIndex]
      if (!note) {
        return
      }

      note.fret = sanitizedFret
    } else {
      tabString.notes.push({
        id: createId(),
        columnIndex,
        fret: sanitizedFret,
      })
      tabString.notes.sort((a, b) => a.columnIndex - b.columnIndex)
    }

    touchDocument()
    persist()
  }

  const addTabBlock = (sectionId: string): TabBlock | null => {
    const targetSection = document.value.sections.find((section) => section.id === sectionId)
    if (!targetSection) {
      return null
    }

    const block: TabBlock = {
      id: createId(),
      kind: 'tab',
      bars: [createDefaultTabBar()],
    }

    targetSection.blocks.push(block)
    touchDocument()
    persist()

    return block
  }

  const addTabBar = (blockId: string): TabBar | null => {
    const block = findTabBlock(blockId)
    if (!block) {
      return null
    }

    if (!Array.isArray(block.bars)) {
      block.bars = []
    }

    // Reassign array to keep deep updates predictable in all render paths.
    const bar = createDefaultTabBar()
    block.bars = [...block.bars, bar]
    touchDocument()
    persist()

    return bar
  }

  const addRhythmLyricBlock = (sectionId: string): RhythmLyricBlock | null => {
    const targetSection = document.value.sections.find((section) => section.id === sectionId)
    if (!targetSection) {
      return null
    }

    const beatsPerBar = 4
    const subdivision = 4
    const block: RhythmLyricBlock = {
      id: createId(),
      kind: 'rhythm-lyric',
      beatsPerBar,
      subdivision,
      bars: [createDefaultRhythmBar(beatsPerBar, subdivision)],
    }

    targetSection.blocks.push(block)
    touchDocument()
    persist()

    return block
  }

  const addRhythmBar = (blockId: string): RhythmBar | null => {
    const block = findRhythmLyricBlock(blockId)
    if (!block) {
      return null
    }

    const beatsPerBar = block.beatsPerBar > 0 ? Math.floor(block.beatsPerBar) : 4
    const subdivision = block.subdivision > 0 ? Math.floor(block.subdivision) : 4
    const bar = createDefaultRhythmBar(beatsPerBar, subdivision)
    block.bars = [...block.bars, bar]
    touchDocument()
    persist()

    return bar
  }

  const updateRhythmSlot = (
    blockId: string,
    barId: string,
    slotId: string,
    patch: Partial<Pick<RhythmSlot, 'chord' | 'lyric'>>,
  ): void => {
    const block = findRhythmLyricBlock(blockId)
    if (!block) {
      return
    }

    const bar = block.bars.find((item) => item.id === barId)
    if (!bar) {
      return
    }

    const slot = bar.slots.find((item) => item.id === slotId)
    if (!slot) {
      return
    }

    if (typeof patch.chord === 'string') {
      slot.chord = patch.chord
    }

    if (typeof patch.lyric === 'string') {
      slot.lyric = patch.lyric
    }

    touchDocument()
    persist()
  }

  const transposeChordsByKeys = (
    fromKeyInput: string,
    toKeyInput: string,
  ): { ok: true } | { ok: false; reason: 'missing-to-key' | 'missing-from-key' | 'invalid-key' | 'same-key' } => {
    const fromKey = fromKeyInput.trim()
    const toKey = toKeyInput.trim()

    if (!toKey) {
      return { ok: false, reason: 'missing-to-key' }
    }

    if (!fromKey) {
      return { ok: false, reason: 'missing-from-key' }
    }

    if (fromKey === toKey) {
      return { ok: false, reason: 'same-key' }
    }

    const delta = getTransposeDelta(fromKey, toKey)
    if (delta === null || parseKeyToSemitone(fromKey) === null || parseKeyToSemitone(toKey) === null) {
      return { ok: false, reason: 'invalid-key' }
    }

    if (delta === 0) {
      return { ok: false, reason: 'same-key' }
    }

    for (const section of document.value.sections) {
      for (const block of section.blocks) {
        if (block.kind !== 'chord-lyric') {
          continue
        }

        for (const line of block.lines) {
          for (const chord of line.chords) {
            chord.chord = transposeChordName(chord.chord, delta)
          }
        }
      }
    }

    document.value.meta = {
      ...document.value.meta,
      key: toKey,
    }
    touchDocument()
    persist()
    return { ok: true }
  }

  // Backward-compatible alias for potential historical naming mismatch.
  const addTabbar = (blockId: string): TabBar | null => addTabBar(blockId)

  return {
    document,
    selection,
    createDefaultDocument,
    replaceDocumentFromUnknown,
    resetDocument,
    updateMeta,
    selectSelection,
    clearSelection,
    addSection,
    updateSection,
    removeSection,
    removeBlock,
    addChordLyricBlock,
    addTabBlock,
    addChordLyricLine,
    updateChordLyricLyrics,
    addPositionedChord,
    updatePositionedChord,
    removePositionedChord,
    updateTabBar,
    updateTabNote,
    addTabBar,
    addTabbar,
    addRhythmLyricBlock,
    addRhythmBar,
    updateRhythmSlot,
    transposeChordsByKeys,
    hydrate,
    persist,
  }
})
