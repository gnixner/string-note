<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { ChordLyricBlock, ChordLyricLine, PositionedChord } from '../../types'

const props = defineProps<{
  block: ChordLyricBlock
}>()

const chordAutocompleteListId = `chord-autocomplete-${props.block.id}`
const COMMON_CHORD_SUGGESTIONS = [
  'C',
  'Cm',
  'C7',
  'Cm7',
  'Cmaj7',
  'Cadd9',
  'D',
  'Dm',
  'D7',
  'Dm7',
  'Dsus2',
  'Dsus4',
  'E',
  'Em',
  'E7',
  'Em7',
  'F',
  'Fm',
  'F7',
  'Fmaj7',
  'G',
  'Gm',
  'G7',
  'Gsus4',
  'A',
  'Am',
  'A7',
  'Am7',
  'B',
  'Bm',
  'B7',
  'Bm7',
  'Bb',
  'Eb',
  'F#',
  'C#',
  'G/B',
  'D/F#',
  'C/E',
] as const

const editorStore = useEditorStore()
const { document: songDocument, selection } = storeToRefs(editorStore)
const lyricInputElements = ref(new Map<string, HTMLInputElement>())
const lyricCaretPositions = ref(new Map<string, number>())
const FOCUS_CHORD_LINE_EVENT = 'string-note:focus-chord-line'

type FocusChordLinePayload = {
  blockId?: unknown
  lineId?: unknown
  chordId?: unknown
}

const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

const getSortedChords = (line: ChordLyricLine): PositionedChord[] => {
  return [...line.chords].sort((a, b) => a.position - b.position)
}

const findSectionIdByBlockId = (blockId: string): string | null => {
  const section = songDocument.value.sections.find((item) => item.blocks.some((block) => block.id === blockId))
  return section?.id ?? null
}

const ensureSectionSelected = (): string | null => {
  const sectionId = findSectionIdByBlockId(props.block.id)
  if (!sectionId) {
    return null
  }

  if (selection.value.kind === 'section' && selection.value.sectionId === sectionId) {
    return sectionId
  }

  editorStore.selectSelection({ kind: 'section', sectionId })
  return sectionId
}

const persistLineStructureChange = (): void => {
  // This component currently mutates block lines directly, then triggers one
  // store write to keep document timestamp/persistence updated.
  const firstLine = props.block.lines[0]
  if (!firstLine) {
    return
  }

  editorStore.updateChordLyricLyrics(props.block.id, firstLine.id, firstLine.lyrics)
}

const handleLyricsInput = (line: ChordLyricLine, event: Event): void => {
  ensureSectionSelected()
  const target = event.target as HTMLInputElement
  cacheLyricCaret(line.id, target.selectionStart)
  editorStore.updateChordLyricLyrics(props.block.id, line.id, target.value)
}

const setLyricsInputRef = (lineId: string, element: Element | null): void => {
  const target = element instanceof HTMLInputElement ? element : null
  if (!target) {
    lyricInputElements.value.delete(lineId)
    lyricCaretPositions.value.delete(lineId)
    return
  }

  lyricInputElements.value.set(lineId, target)
}

// Cache caret per line so toolbar/shortcut actions can insert chords reliably.
const cacheLyricCaret = (lineId: string, selectionStart: number | null): void => {
  if (typeof selectionStart !== 'number' || !Number.isFinite(selectionStart)) {
    return
  }

  lyricCaretPositions.value.set(lineId, Math.max(0, Math.floor(selectionStart)))
}

const handleLyricCaretEvent = (lineId: string, event: Event): void => {
  const target = event.target as HTMLInputElement
  cacheLyricCaret(lineId, target.selectionStart)
}

const handleLyricsInteract = (lineId: string, event: Event): void => {
  ensureSectionSelected()
  handleLyricCaretEvent(lineId, event)
}

const getEditorLineDomId = (blockId: string, lineId: string): string => {
  return `chord-editor-line-${blockId}-${lineId}`
}

const getLyricsInputDomId = (blockId: string, lineId: string): string => {
  return `chord-editor-lyrics-input-${blockId}-${lineId}`
}

const getChordInputDomId = (blockId: string, lineId: string, chordId: string): string => {
  return `chord-editor-chord-input-${blockId}-${lineId}-${chordId}`
}

const focusLyricsInput = (lineId: string): void => {
  const lyricInput =
    lyricInputElements.value.get(lineId) ??
    (document.getElementById(getLyricsInputDomId(props.block.id, lineId)) as HTMLInputElement | null)

  lyricInput?.focus()
  lyricInput?.select()
}

const focusChordInput = (lineId: string, chordId: string): void => {
  const chordInput = document.getElementById(getChordInputDomId(props.block.id, lineId, chordId)) as
    | HTMLInputElement
    | null
  chordInput?.focus()
  chordInput?.select()
}

const isInsertChordHotkey = (event: KeyboardEvent): boolean => {
  if (event.isComposing) {
    return false
  }

  if (!(event.metaKey || event.ctrlKey)) {
    return false
  }

  const key = event.key.toLowerCase()
  return key === 'k' || event.code === 'KeyK'
}

const insertChordFromLyricsShortcut = (line: ChordLyricLine, input: HTMLInputElement): void => {
  cacheLyricCaret(line.id, input.selectionStart)

  const caretPosition = lyricCaretPositions.value.get(line.id)
  const addedChord =
    typeof caretPosition === 'number'
      ? editorStore.addPositionedChord(props.block.id, line.id, {
          position: Math.min(Math.max(caretPosition, 0), line.lyrics.length),
        })
      : editorStore.addPositionedChord(props.block.id, line.id)

  if (!addedChord) {
    return
  }

  void nextTick(() => {
    focusChordInput(line.id, addedChord.id)
  })
}

const getFocusedLyricsLine = (): { line: ChordLyricLine; input: HTMLInputElement } | null => {
  const activeElement = document.activeElement
  if (!(activeElement instanceof HTMLInputElement)) {
    return null
  }

  for (const [lineId, input] of lyricInputElements.value.entries()) {
    if (input !== activeElement) {
      continue
    }

    const line = props.block.lines.find((item) => item.id === lineId)
    if (!line) {
      return null
    }

    return {
      line,
      input,
    }
  }

  return null
}

const handleFocusFromPreview = (event: Event): void => {
  const customEvent = event as CustomEvent<FocusChordLinePayload>
  const payload = customEvent.detail
  if (!payload || payload.blockId !== props.block.id || typeof payload.lineId !== 'string') {
    return
  }

  const targetLineId = payload.lineId
  if (typeof payload.chordId === 'string') {
    const chordInput = document.getElementById(
      getChordInputDomId(props.block.id, targetLineId, payload.chordId),
    ) as HTMLInputElement | null
    if (!chordInput) {
      return
    }

    chordInput.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    })
    chordInput.focus()
    chordInput.select()
    return
  }

  const lineRow = document.getElementById(getEditorLineDomId(props.block.id, targetLineId))
  lineRow?.scrollIntoView({
    behavior: 'smooth',
    block: 'center',
  })
  focusLyricsInput(targetLineId)
}

const handleAddLine = (): void => {
  ensureSectionSelected()
  props.block.lines.push({
    id: createId(),
    lyrics: '',
    chords: [],
  })
  persistLineStructureChange()
}

const insertLineAfter = (lineId: string): string | null => {
  const currentIndex = props.block.lines.findIndex((line) => line.id === lineId)
  if (currentIndex < 0) {
    return null
  }

  const newLineId = createId()
  props.block.lines.splice(currentIndex + 1, 0, {
    id: newLineId,
    lyrics: '',
    chords: [],
  })
  persistLineStructureChange()

  return newLineId
}

const handleRemoveLine = (lineId: string): void => {
  ensureSectionSelected()
  if (props.block.lines.length <= 1) {
    return
  }

  const nextLines = props.block.lines.filter((line) => line.id !== lineId)
  if (nextLines.length === props.block.lines.length) {
    return
  }

  props.block.lines = nextLines
  lyricCaretPositions.value.delete(lineId)
  lyricInputElements.value.delete(lineId)
  persistLineStructureChange()
}

const handleAddChord = (line: ChordLyricLine): void => {
  ensureSectionSelected()
  const cursorPosition = lyricCaretPositions.value.get(line.id)

  if (typeof cursorPosition === 'number') {
    const clampedPosition = Math.min(Math.max(cursorPosition, 0), line.lyrics.length)
    editorStore.addPositionedChord(props.block.id, line.id, {
      position: clampedPosition,
    })
    return
  }

  editorStore.addPositionedChord(props.block.id, line.id)
}

const handleLyricsKeydown = (line: ChordLyricLine, event: KeyboardEvent): void => {
  // Enter creates a new line below current line for fast lyric authoring.
  if (event.key === 'Enter') {
    ensureSectionSelected()
    event.preventDefault()
    event.stopPropagation()

    const insertedLineId = insertLineAfter(line.id)
    if (!insertedLineId) {
      return
    }

    void nextTick(() => {
      focusLyricsInput(insertedLineId)
    })
    return
  }

  if (event.defaultPrevented) {
    return
  }

  if (!isInsertChordHotkey(event)) {
    return
  }

  ensureSectionSelected()
  event.preventDefault()
  event.stopPropagation()

  const target = event.target
  if (!(target instanceof HTMLInputElement)) {
    return
  }

  insertChordFromLyricsShortcut(line, target)
}

const normalizeChordInput = (raw: string): string => {
  const match = raw.match(/^([a-gA-G])([#b]?)(.*)$/)
  if (!match) {
    return raw
  }

  const root = match[1] ?? ''
  const accidental = match[2] ?? ''
  const suffix = match[3] ?? ''
  if (!root) {
    return raw
  }

  return `${root.toUpperCase()}${accidental}${suffix}`
}

const handleChordInput = (lineId: string, chordId: string, event: Event): void => {
  ensureSectionSelected()
  const target = event.target as HTMLInputElement
  const normalizedValue = normalizeChordInput(target.value)
  if (normalizedValue !== target.value) {
    target.value = normalizedValue
  }

  editorStore.updatePositionedChord(props.block.id, lineId, chordId, {
    chord: normalizedValue,
  })
}

const handleChordInteract = (): void => {
  ensureSectionSelected()
}

const removeChordWithFocus = (line: ChordLyricLine, chordId: string, prefer: 'previous' | 'next'): void => {
  ensureSectionSelected()
  const sortedChords = getSortedChords(line)
  const currentIndex = sortedChords.findIndex((item) => item.id === chordId)
  if (currentIndex < 0) {
    return
  }

  const previousChordId = currentIndex > 0 ? sortedChords[currentIndex - 1]?.id ?? null : null
  const nextChordId =
    currentIndex < sortedChords.length - 1 ? sortedChords[currentIndex + 1]?.id ?? null : null
  const fallbackNeighborId = prefer === 'previous' ? nextChordId : previousChordId
  const preferredNeighborId = prefer === 'previous' ? previousChordId : nextChordId

  editorStore.removePositionedChord(props.block.id, line.id, chordId)

  void nextTick(() => {
    const focusTargetId = preferredNeighborId ?? fallbackNeighborId
    if (focusTargetId) {
      focusChordInput(line.id, focusTargetId)
      return
    }

    focusLyricsInput(line.id)
  })
}

const handleChordKeydown = (line: ChordLyricLine, chordId: string, event: KeyboardEvent): void => {
  // Tab cycles chord inputs; at row end it creates the next chord.
  if (event.key === 'Tab') {
    const sortedChords = getSortedChords(line)
    const currentIndex = sortedChords.findIndex((item) => item.id === chordId)
    if (currentIndex < 0) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    if (event.shiftKey) {
      const previousChordId = currentIndex > 0 ? sortedChords[currentIndex - 1]?.id ?? null : null
      if (previousChordId) {
        focusChordInput(line.id, previousChordId)
        return
      }

      focusLyricsInput(line.id)
      return
    }

    const nextChordId = currentIndex < sortedChords.length - 1 ? sortedChords[currentIndex + 1]?.id ?? null : null
    if (nextChordId) {
      focusChordInput(line.id, nextChordId)
      return
    }

    const addedChord = editorStore.addPositionedChord(props.block.id, line.id)
    if (!addedChord) {
      return
    }

    void nextTick(() => {
      focusChordInput(line.id, addedChord.id)
    })
    return
  }

  // Delete removes current chord directly and focuses next neighbor.
  if (event.key === 'Delete') {
    event.preventDefault()
    event.stopPropagation()
    removeChordWithFocus(line, chordId, 'next')
    return
  }

  // Ctrl + Backspace removes current chord directly and focuses previous neighbor.
  if (event.key === 'Backspace' && event.ctrlKey) {
    event.preventDefault()
    event.stopPropagation()
    removeChordWithFocus(line, chordId, 'previous')
    return
  }

  if (event.key !== 'Backspace') {
    return
  }

  const target = event.target as HTMLInputElement
  if (target.value !== '') {
    return
  }

  event.preventDefault()
  removeChordWithFocus(line, chordId, 'previous')
}

const handlePositionInput = (line: ChordLyricLine, chordId: string, event: Event): void => {
  ensureSectionSelected()
  const target = event.target as HTMLInputElement
  const raw = target.value.trim()

  if (!raw) {
    return
  }

  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) {
    return
  }

  editorStore.updatePositionedChord(props.block.id, line.id, chordId, {
    position: Math.floor(parsed),
  })
}

const handleRemoveChord = (lineId: string, chordId: string): void => {
  ensureSectionSelected()
  editorStore.removePositionedChord(props.block.id, lineId, chordId)
}

const handleGlobalShortcutKeydown = (event: KeyboardEvent): void => {
  // Global capture ensures Cmd/Ctrl+K still works when browser shortcuts compete.
  if (event.defaultPrevented || !isInsertChordHotkey(event)) {
    return
  }

  const focusedLyricsLine = getFocusedLyricsLine()
  if (!focusedLyricsLine) {
    return
  }

  event.preventDefault()
  event.stopPropagation()
  insertChordFromLyricsShortcut(focusedLyricsLine.line, focusedLyricsLine.input)
}

onMounted(() => {
  window.addEventListener(FOCUS_CHORD_LINE_EVENT, handleFocusFromPreview as EventListener)
  window.addEventListener('keydown', handleGlobalShortcutKeydown, { capture: true })
})

onBeforeUnmount(() => {
  window.removeEventListener(FOCUS_CHORD_LINE_EVENT, handleFocusFromPreview as EventListener)
  window.removeEventListener('keydown', handleGlobalShortcutKeydown, { capture: true })
})
</script>

<template>
  <section class="chord-editor">
    <div class="editor-header">
      <strong>{{ TEXTS.chordLyricLabel }}块</strong>
      <button type="button" @click="handleAddLine">+ 新增行</button>
    </div>

    <div class="line-list">
      <div
        v-for="line in block.lines"
        :id="getEditorLineDomId(block.id, line.id)"
        :key="line.id"
        class="line-item"
      >
        <label>
          <span>歌词</span>
          <input
            :id="getLyricsInputDomId(block.id, line.id)"
            v-model="line.lyrics"
            type="text"
            :ref="(el) => setLyricsInputRef(line.id, el as Element | null)"
            @input="handleLyricsInput(line, $event)"
            @focus="handleLyricsInteract(line.id, $event)"
            @click="handleLyricsInteract(line.id, $event)"
            @keydown="handleLyricsKeydown(line, $event)"
            @keyup="handleLyricCaretEvent(line.id, $event)"
            @select="handleLyricCaretEvent(line.id, $event)"
          />
        </label>

        <div class="chord-list">
          <div v-for="chord in getSortedChords(line)" :key="chord.id" class="chord-item">
            <label class="chord-field chord-name">
              <span>和弦</span>
              <input
                :id="getChordInputDomId(block.id, line.id, chord.id)"
                type="text"
                :list="chordAutocompleteListId"
                :value="chord.chord"
                @input="handleChordInput(line.id, chord.id, $event)"
                @focus="handleChordInteract"
                @click="handleChordInteract"
                @keydown="handleChordKeydown(line, chord.id, $event)"
              />
            </label>

            <label class="chord-field chord-position">
              <span>位置</span>
              <input
                type="number"
                min="0"
                :max="line.lyrics.length"
                :value="chord.position"
                @input="handlePositionInput(line, chord.id, $event)"
              />
            </label>

            <button type="button" @click="handleRemoveChord(line.id, chord.id)">删除和弦</button>
          </div>
        </div>

        <div class="line-actions">
          <button type="button" @click="handleAddChord(line)">+ 新增和弦</button>
          <button type="button" :disabled="block.lines.length <= 1" @click="handleRemoveLine(line.id)">删除行</button>
        </div>
      </div>
    </div>

    <datalist :id="chordAutocompleteListId">
      <option v-for="chordName in COMMON_CHORD_SUGGESTIONS" :key="chordName" :value="chordName" />
    </datalist>
  </section>
</template>

<style scoped>
.chord-editor {
  display: grid;
  gap: 8px;
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.line-list {
  display: grid;
  gap: 8px;
}

.line-item {
  display: grid;
  gap: 8px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 8px;
}

label {
  display: grid;
  gap: 4px;
}

.chord-list {
  display: grid;
  gap: 6px;
}

.chord-item {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 8px;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.chord-field {
  display: grid;
  gap: 4px;
}

.chord-name {
  flex: 1;
  min-width: 120px;
}

.chord-position {
  width: 92px;
}

.chord-position input {
  width: 100%;
}

.line-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

span {
  font-size: 13px;
  color: #4b5563;
}

input {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  padding: 6px 8px;
}

button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f9fafb;
  padding: 6px 10px;
  cursor: pointer;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>
