<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useEditorStore } from '../../stores/editor'
import type { ChordLyricBlock, ChordLyricLine } from '../../types'

const props = defineProps<{
  block: ChordLyricBlock
  sectionId: string
}>()
const editorStore = useEditorStore()

const FOCUS_CHORD_LINE_EVENT = 'string-note:focus-chord-line'

const getPreviewLineDomId = (blockId: string, lineId: string): string => {
  return `chord-preview-line-${blockId}-${lineId}`
}

const ensureSectionSelected = (): void => {
  const currentSelection = editorStore.selection
  if (currentSelection.kind === 'section' && currentSelection.sectionId === props.sectionId) {
    return
  }

  editorStore.selectSelection({ kind: 'section', sectionId: props.sectionId })
}

const handleLineClick = (lineId: string): void => {
  ensureSectionSelected()

  window.dispatchEvent(
    new CustomEvent(FOCUS_CHORD_LINE_EVENT, {
      detail: {
        blockId: props.block.id,
        lineId,
      },
    }),
  )
}

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value))
}

type DragState = {
  blockId: string
  lineId: string
  chordId: string
  lyricsLength: number
  startPosition: number
  draftPosition: number
  pointerStartX: number
  hasMoved: boolean
}

const lineTrackElements = ref(new Map<string, HTMLDivElement>())
const dragState = ref<DragState | null>(null)
const lastDragEndAt = ref(0)

const getSortedChords = (line: ChordLyricLine) => {
  return [...line.chords].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
}

const setLineTrackRef = (lineId: string, element: Element | null): void => {
  const target = element instanceof HTMLDivElement ? element : null
  if (!target) {
    lineTrackElements.value.delete(lineId)
    return
  }

  lineTrackElements.value.set(lineId, target)
}

const getTrackWidthStyle = (line: ChordLyricLine): string => {
  // Use monospace `ch` width so drag position maps to character slots.
  return `${Math.max(1, line.lyrics.length + 1)}ch`
}

const getChordStyle = (line: ChordLyricLine, chordId: string, defaultPosition: number): { left: string } => {
  if (
    dragState.value &&
    dragState.value.lineId === line.id &&
    dragState.value.chordId === chordId
  ) {
    return {
      left: `${dragState.value.draftPosition}ch`,
    }
  }

  return {
    left: `${defaultPosition}ch`,
  }
}

const getSlotPositionFromPointer = (lineId: string, lyricsLength: number, clientX: number): number | null => {
  const track = lineTrackElements.value.get(lineId)
  if (!track) {
    return null
  }

  const rect = track.getBoundingClientRect()
  if (rect.width <= 0) {
    return null
  }

  const relativeX = clientX - rect.left
  const slotCount = lyricsLength + 1
  const slotWidth = rect.width / slotCount
  if (slotWidth <= 0) {
    return null
  }

  // Use slot start (floor) to avoid off-by-one when clicking inside current slot.
  const roughPosition = Math.floor(relativeX / slotWidth)
  return clamp(roughPosition, 0, lyricsLength)
}

const cleanupDrag = (): void => {
  window.removeEventListener('mousemove', handleDragMove)
  window.removeEventListener('mouseup', handleDragEnd)
  document.body.style.removeProperty('user-select')
}

const handleDragMove = (event: MouseEvent): void => {
  const current = dragState.value
  if (!current) {
    return
  }

  const movedDistance = Math.abs(event.clientX - current.pointerStartX)
  const hasCrossedThreshold = movedDistance >= 4
  if (!current.hasMoved && !hasCrossedThreshold) {
    return
  }

  const nextPosition = getSlotPositionFromPointer(current.lineId, current.lyricsLength, event.clientX)
  if (nextPosition === null) {
    return
  }

  dragState.value = {
    ...current,
    hasMoved: true,
    draftPosition: nextPosition,
  }
}

const handleDragEnd = (): void => {
  const current = dragState.value
  cleanupDrag()
  dragState.value = null

  if (!current) {
    return
  }

  // Treat small click/no-move as click, not drag update.
  if (!current.hasMoved) {
    return
  }

  lastDragEndAt.value = Date.now()

  const finalPosition = clamp(current.draftPosition, 0, current.lyricsLength)
  if (finalPosition === current.startPosition) {
    return
  }

  // Store handles final position normalization/uniqueness.
  editorStore.updatePositionedChord(current.blockId, current.lineId, current.chordId, {
    position: finalPosition,
  })
}

const handleChordMouseDown = (line: ChordLyricLine, chordId: string, position: number, event: MouseEvent): void => {
  if (event.button !== 0) {
    return
  }

  ensureSectionSelected()
  event.preventDefault()
  event.stopPropagation()

  const normalizedStartPosition = clamp(Math.floor(position), 0, line.lyrics.length)

  dragState.value = {
    blockId: props.block.id,
    lineId: line.id,
    chordId,
    lyricsLength: line.lyrics.length,
    startPosition: normalizedStartPosition,
    draftPosition: normalizedStartPosition,
    pointerStartX: event.clientX,
    hasMoved: false,
  }

  document.body.style.setProperty('user-select', 'none')
  window.addEventListener('mousemove', handleDragMove)
  window.addEventListener('mouseup', handleDragEnd)
}

const getLyricsLine = (line: ChordLyricLine): string => {
  return line.lyrics.length > 0 ? line.lyrics : ' '
}

const handleChordClick = (lineId: string, chordId: string): void => {
  ensureSectionSelected()

  // Skip focus dispatch when the previous action is a real drag.
  if (Date.now() - lastDragEndAt.value < 150) {
    return
  }

  window.dispatchEvent(
    new CustomEvent(FOCUS_CHORD_LINE_EVENT, {
      detail: {
        blockId: props.block.id,
        lineId,
        chordId,
      },
    }),
  )
}

onBeforeUnmount(() => {
  cleanupDrag()
})
</script>

<template>
  <section class="chord-preview">
    <div
      v-for="line in block.lines"
      :id="getPreviewLineDomId(block.id, line.id)"
      :key="line.id"
      class="line-row"
      role="button"
      tabindex="0"
      @click="handleLineClick(line.id)"
    >
      <div
        class="chord-line"
        :style="{ width: getTrackWidthStyle(line) }"
        :ref="(el) => setLineTrackRef(line.id, el as Element | null)"
      >
        <span
          v-for="chord in getSortedChords(line)"
          :key="chord.id"
          class="chord-chip"
          :class="{
            dragging:
              dragState &&
              dragState.lineId === line.id &&
              dragState.chordId === chord.id,
          }"
          :style="getChordStyle(line, chord.id, chord.position)"
          @mousedown="handleChordMouseDown(line, chord.id, chord.position, $event)"
          @click.stop="handleChordClick(line.id, chord.id)"
        >
          {{ chord.chord }}
        </span>
      </div>
      <p
        :class="[
          'lyric-line',
          {
            'drag-active': dragState && dragState.lineId === line.id,
          },
        ]"
      >
        {{ getLyricsLine(line) }}
        <span
          v-if="dragState && dragState.lineId === line.id"
          class="position-guide"
          :style="{ left: `${dragState.draftPosition}ch` }"
          aria-hidden="true"
        />
      </p>
    </div>
  </section>
</template>

<style scoped>
.chord-preview {
  display: grid;
  gap: 8px;
}

.line-row {
  position: relative;
  isolation: isolate;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 8px;
  overflow-x: auto;
  font-family: Menlo, Monaco, Consolas, 'Courier New', monospace;
  cursor: pointer;
  background: #ffffff;
}

.line-row:hover {
  border-color: #d1d5db;
  background: #f8fafc;
}

.chord-line,
.lyric-line {
  margin: 0;
  white-space: pre;
  line-height: 1.35;
}

.chord-line {
  position: relative;
  min-height: 22px;
  color: #111827;
  margin-bottom: 2px;
  z-index: 1;
}

.lyric-line {
  color: #374151;
  width: max-content;
  position: relative;
  z-index: 1;
  border-radius: 4px;
  padding: 1px 2px;
}

.lyric-line.drag-active {
  background: rgba(0, 0, 0, 0.03);
}

.chord-chip {
  position: absolute;
  top: 0;
  transform: translateX(0);
  font-weight: 600;
  line-height: 1.35;
  padding: 0 2px;
  border-radius: 4px;
  cursor: grab;
  background: rgba(226, 232, 240, 0.72);
  box-shadow: inset 0 0 0 1px rgba(148, 163, 184, 0.42);
  user-select: none;
  z-index: 2;
  transition: background-color 0.14s ease, box-shadow 0.14s ease, opacity 0.14s ease;
}

.chord-chip:hover {
  background: rgba(191, 219, 254, 0.78);
  box-shadow: inset 0 0 0 1px rgba(59, 130, 246, 0.42);
  z-index: 3;
}

.chord-chip:active {
  cursor: grabbing;
}

.chord-chip.dragging {
  opacity: 0.9;
  cursor: grabbing;
  transform: scale(1.05);
  background: rgba(147, 197, 253, 0.75);
  box-shadow:
    inset 0 0 0 1px rgba(37, 99, 235, 0.42),
    0 2px 6px rgba(15, 23, 42, 0.16);
  z-index: 4;
}

.position-guide {
  position: absolute;
  top: 1px;
  bottom: 1px;
  width: 1px;
  background: rgba(37, 99, 235, 0.6);
  pointer-events: none;
  z-index: 3;
}
</style>
