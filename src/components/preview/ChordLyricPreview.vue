<script setup lang="ts">
import { TEXTS } from '../../constants/texts'
import type { ChordLyricBlock, ChordLyricLine } from '../../types'

defineProps<{
  block: ChordLyricBlock
}>()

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
    <p class="block-title">{{ TEXTS.chordLyricLabel }}</p>

    <div v-for="line in block.lines" :key="line.id" class="line-row">
      <p class="chord-line">{{ getChordLine(line) }}</p>
      <p class="lyric-line">{{ getLyricsLine(line) }}</p>
    </div>
  </section>
</template>

<style scoped>
.chord-preview {
  display: grid;
  gap: 6px;
}

.block-title {
  margin: 0;
  font-size: 13px;
  color: #4b5563;
}

.line-row {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 6px;
  overflow-x: auto;
  font-family: Menlo, Monaco, Consolas, 'Courier New', monospace;
}

.chord-line,
.lyric-line {
  margin: 0;
  white-space: pre;
  line-height: 1.4;
}

.chord-line {
  font-weight: 600;
  color: #111827;
}

.lyric-line {
  color: #374151;
}
</style>
