export type EditorSchemaVersion = 1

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
  key?: string
  capo?: number
  tempo?: number
  timeSignature?: TimeSignature
  tuning?: [string, string, string, string, string, string]
}

export interface ChordToken {
  id: string
  lyric: string
  chord?: string
}

export interface ChordLyricLine {
  id: string
  tokens: ChordToken[]
}

export type SectionBlockKind = 'chord-lyric' | 'tab'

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
  beatsPerBar: number
  subdivision: number
  strings: [TabString, TabString, TabString, TabString, TabString, TabString]
}

export interface TabBlock extends SectionBlockBase {
  kind: 'tab'
  bars: TabBar[]
}

export type SectionBlock = ChordLyricBlock | TabBlock

export interface SongSection {
  id: string
  type: SectionType
  title: string
  blocks: SectionBlock[]
}

export interface SongDocument {
  id: string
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
