<script setup lang="ts">
import { TEXTS } from '../../constants/texts'
import type { ChordLyricBlock, ChordToken } from '../../types'

defineProps<{
  block: ChordLyricBlock
}>()

const getChordText = (token: ChordToken): string => token.chord?.trim() || '-'
const getLyricText = (token: ChordToken): string => token.lyric?.trim() || ' '
</script>

<template>
  <section class="chord-preview">
    <p class="block-title">{{ TEXTS.chordLyricLabel }}</p>

    <div v-for="line in block.lines" :key="line.id" class="line-row">
      <div v-if="line.tokens.length > 0" class="tokens-row">
        <div v-for="token in line.tokens" :key="token.id" class="token-cell">
          <p class="chord-text">{{ getChordText(token) }}</p>
          <p class="lyric-text">{{ getLyricText(token) }}</p>
        </div>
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
}

.tokens-row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.token-cell {
  min-width: 56px;
}

.chord-text,
.lyric-text,
.empty-line {
  margin: 0;
  line-height: 1.3;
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
