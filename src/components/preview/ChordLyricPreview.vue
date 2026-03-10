<script setup lang="ts">
import { TEXTS } from '../../constants/texts'
import type { ChordLyricBlock, ChordToken } from '../../types'

defineProps<{
  block: ChordLyricBlock
}>()

const CHORD_PLACEHOLDER = '\u00A0'

const getChordText = (token: ChordToken): string => token.chord?.trim() || CHORD_PLACEHOLDER
const getLyricText = (token: ChordToken): string => token.lyric?.trim() || ' '
</script>

<template>
  <section class="chord-preview">
    <p class="block-title">{{ TEXTS.chordLyricLabel }}</p>

    <div v-for="line in block.lines" :key="line.id" class="line-row">
      <div v-if="line.tokens.length > 0" class="tokens-row">
        <p v-for="token in line.tokens" :key="`${token.id}-chord`" class="token-cell chord-text">
          {{ getChordText(token) }}
        </p>
        <p v-for="token in line.tokens" :key="`${token.id}-lyric`" class="token-cell lyric-text">
          {{ getLyricText(token) }}
        </p>
      </div>
      <p v-else class="empty-line">-</p>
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
}

.tokens-row {
  display: inline-grid;
  grid-auto-flow: column;
  grid-template-rows: auto auto;
  grid-auto-columns: minmax(56px, auto);
  column-gap: 8px;
  row-gap: 2px;
  min-width: 100%;
  font-family: Menlo, Monaco, Consolas, 'Courier New', monospace;
}

.chord-text,
.lyric-text,
.empty-line {
  margin: 0;
  line-height: 1.35;
}

.token-cell {
  text-align: left;
}

.chord-text {
  font-weight: 600;
}

.lyric-text {
  color: #374151;
}

.empty-line {
  color: #9ca3af;
}
</style>
