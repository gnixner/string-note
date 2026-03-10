import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  ChordLyricBlock,
  ChordLyricLine,
  ChordToken,
  EditorSchemaVersion,
  EditorSelection,
  SectionType,
  SongDocument,
  SongMeta,
  SongSection,
  TabBar,
  TabBlock,
  TabString,
} from '../types'

const STORAGE_KEY = 'string-note:editor-state'
const CURRENT_SCHEMA_VERSION: EditorSchemaVersion = 1

type PersistedEditorState = {
  document: SongDocument
  selection: EditorSelection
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

const createDefaultSongMeta = (): SongMeta => ({
  id: createId(),
  title: 'Untitled Song',
  artist: 'Unknown Artist',
  timeSignature: {
    beatsPerBar: 4,
    beatUnit: 4,
  },
  tuning: ['E', 'A', 'D', 'G', 'B', 'E'],
})

const createDefaultChordToken = (): ChordToken => ({
  id: createId(),
  lyric: '',
  chord: '',
})

const createDefaultChordLyricLine = (): ChordLyricLine => ({
  id: createId(),
  tokens: [createDefaultChordToken()],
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

const isCompatibleDocument = (value: unknown): value is SongDocument => {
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

const isPersistedEditorState = (value: unknown): value is PersistedEditorState => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<PersistedEditorState>
  return isCompatibleDocument(candidate.document) && !!candidate.selection
}

export const useEditorStore = defineStore('editor', () => {
  const document = ref<SongDocument>(createDefaultDocument())
  const selection = ref<EditorSelection>({ kind: 'none' })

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
      if (!isPersistedEditorState(parsed)) {
        return false
      }

      document.value = parsed.document
      selection.value = parsed.selection
      return true
    } catch {
      // Ignore invalid JSON and keep defaults.
      return false
    }
  }

  const touchDocument = (): void => {
    document.value.updatedAt = createNowIso()
  }

  const resetDocument = (nextDocument?: SongDocument): void => {
    if (nextDocument && isCompatibleDocument(nextDocument)) {
      document.value = nextDocument
    } else {
      document.value = createDefaultDocument()
    }

    selection.value = { kind: 'none' }
    persist()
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

  const findTabBlock = (blockId: string): TabBlock | null => {
    for (const section of document.value.sections) {
      const block = section.blocks.find((item) => item.id === blockId && item.kind === 'tab')
      if (block && block.kind === 'tab') {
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

  const updateChordLyricLine = (blockId: string, lineId: string, patch: { lyric?: string; chord?: string }): void => {
    const block = findChordLyricBlock(blockId)
    if (!block) {
      return
    }

    const line = block.lines.find((item) => item.id === lineId)
    if (!line) {
      return
    }

    if (!line.tokens[0]) {
      line.tokens.push(createDefaultChordToken())
    }

    const targetToken = line.tokens[0] ?? createDefaultChordToken()
    line.tokens[0] = {
      id: targetToken.id,
      lyric: patch.lyric ?? targetToken.lyric,
      chord: patch.chord ?? targetToken.chord,
    }

    touchDocument()
    persist()
  }

  const updateChordToken = (
    blockId: string,
    lineId: string,
    tokenId: string,
    patch: Partial<Pick<ChordToken, 'lyric' | 'chord'>>,
  ): void => {
    const block = findChordLyricBlock(blockId)
    if (!block) {
      return
    }

    const line = block.lines.find((item) => item.id === lineId)
    if (!line) {
      return
    }

    const tokenIndex = line.tokens.findIndex((item) => item.id === tokenId)
    if (tokenIndex < 0) {
      return
    }

    const currentToken = line.tokens[tokenIndex]
    if (!currentToken) {
      return
    }
    line.tokens[tokenIndex] = {
      id: currentToken.id,
      lyric: patch.lyric ?? currentToken.lyric,
      chord: patch.chord ?? currentToken.chord,
    }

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

    if (fret === null) {
      if (noteIndex < 0) {
        return
      }

      tabString.notes.splice(noteIndex, 1)
      touchDocument()
      persist()
      return
    }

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

  return {
    document,
    selection,
    createDefaultDocument,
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
    updateChordLyricLine,
    updateChordToken,
    updateTabBar,
    updateTabNote,
    hydrate,
    persist,
  }
})
