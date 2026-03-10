<script setup lang="ts">
import type { ChordLyricBlock, ChordLyricLine } from '../../types'

const props = defineProps<{
  block: ChordLyricBlock
}>()

const FOCUS_CHORD_LINE_EVENT = 'string-note:focus-chord-line'

const getPreviewLineDomId = (blockId: string, lineId: string): string => {
  return `chord-preview-line-${blockId}-${lineId}`
}

const handleLineClick = (lineId: string): void => {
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

const getChordLine = (line: ChordLyricLine): string => {
  const slotCount = line.lyrics.length + 1
  const slots = Array.from({ length: slotCount }, () => ' ')
  const sortedChords = [...line.chords].sort((a, b) => a.position - b.position)

  for (const chord of sortedChords) {
    const chordText = chord.chord.trim()
    if (!chordText) {
      continue
    }

    const position = clamp(Math.floor(chord.position), 0, line.lyrics.length)
    slots[position] = chordText
  }

  return slots.join('')
}

const getLyricsLine = (line: ChordLyricLine): string => {
  return line.lyrics.length > 0 ? line.lyrics : ' '
}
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
      <p class="chord-line">{{ getChordLine(line) }}</p>
      <p class="lyric-line">{{ getLyricsLine(line) }}</p>
    </div>
  </section>
</template>

<style scoped>
.chord-preview {
  display: grid;
  gap: 8px;
}

.line-row {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 8px;
  overflow-x: auto;
  font-family: Menlo, Monaco, Consolas, 'Courier New', monospace;
  cursor: pointer;
}

.line-row:hover {
  border-color: #93c5fd;
  background: #f8fbff;
}

.chord-line,
.lyric-line {
  margin: 0;
  white-space: pre;
  line-height: 1.35;
}

.chord-line {
  font-weight: 600;
  color: #111827;
  margin-bottom: 2px;
}

.lyric-line {
  color: #374151;
}
</style>
