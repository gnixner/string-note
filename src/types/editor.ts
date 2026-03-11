export type EditorSchemaVersion = 2

export type ISODateString = string

export type SectionType =
  | 'intro'
  | 'verse'
  | 'chorus'
  | 'bridge'
  | 'solo'
  | 'outro'
  | 'custom'

export interface TimeSignature {
  beatsPerBar: number
  beatUnit: 2 | 4 | 8 | 16
}

export interface SongMeta {
  id: string
  title: string
  artist: string
  composer?: string
  key: string
  capo: number | null
  tempo?: number
  timeSignature?: TimeSignature
  tuning?: [string, string, string, string, string, string]
}

export interface ChordLyricLine {
  id: string
  // Full lyric content for one rendered line.
  lyrics: string
  // Chords are positioned against lyric character slots.
  chords: PositionedChord[]
}

export interface PositionedChord {
  id: string
  chord: string
  // 0-based insertion slot in lyrics, valid range: 0..lyrics.length
  // In the same line, position should be unique.
  position: number
}

export type SectionBlockKind = 'chord-lyric' | 'tab' | 'rhythm-lyric'

export interface SectionBlockBase {
  id: string
  kind: SectionBlockKind
}

export interface ChordLyricBlock extends SectionBlockBase {
  kind: 'chord-lyric'
  lines: ChordLyricLine[]
}

export type FretValue = number | null

export interface TabNote {
  id: string
  // 0-based column index in one bar grid.
  columnIndex: number
  fret: FretValue
}

export interface TabString {
  id: string
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6
  notes: TabNote[]
}

export interface TabBar {
  id: string
  // Kept as base rhythm metadata for future rendering/print grouping.
  beatsPerBar: number
  subdivision: number
  strings: [TabString, TabString, TabString, TabString, TabString, TabString]
}

export interface TabBlock extends SectionBlockBase {
  kind: 'tab' | 'rhythm-lyric'
  bars: TabBar[]
}

export interface RhythmSlot {
  id: string
  index: number
  chord: string
  lyric: string
}

export interface RhythmBar extends TabBar {
  slots: RhythmSlot[]
}

export interface RhythmLyricBlock extends TabBlock {
  kind: 'rhythm-lyric'
  beatsPerBar: number
  subdivision: number
  bars: RhythmBar[]
}

export type SectionBlock = ChordLyricBlock | TabBlock | RhythmLyricBlock

export interface SongSection {
  id: string
  type: SectionType
  title: string
  blocks: SectionBlock[]
}

export interface SongDocument {
  id: string
  // Used by hydrate/import compatibility checks.
  version: EditorSchemaVersion
  meta: SongMeta
  sections: SongSection[]
  createdAt: ISODateString
  updatedAt: ISODateString
}

export type EditorSelection =
  | {
      kind: 'none'
    }
  | {
      kind: 'meta'
      metaId: string
      field?: keyof SongMeta
    }
  | {
      kind: 'section'
      sectionId: string
    }
  | {
      kind: 'chord-token'
      sectionId: string
      blockId: string
      lineId: string
      tokenId: string
    }
  | {
      kind: 'tab-note'
      sectionId: string
      blockId: string
      barId: string
      stringId: string
      noteId: string
    }
