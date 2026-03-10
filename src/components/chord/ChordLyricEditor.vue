<script setup lang="ts">
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { ChordLyricBlock, ChordLyricLine } from '../../types'

const props = defineProps<{
  block: ChordLyricBlock
}>()

const editorStore = useEditorStore()

const getPrimaryToken = (line: ChordLyricLine) => line.tokens[0]

const getLyricValue = (line: ChordLyricLine): string => {
  return getPrimaryToken(line)?.lyric ?? ''
}

const getChordValue = (line: ChordLyricLine): string => {
  return getPrimaryToken(line)?.chord ?? ''
}

const handleLyricInput = (lineId: string, event: Event): void => {
  const target = event.target as HTMLInputElement
  editorStore.updateChordLyricLine(props.block.id, lineId, { lyric: target.value })
}

const handleChordInput = (lineId: string, event: Event): void => {
  const target = event.target as HTMLInputElement
  editorStore.updateChordLyricLine(props.block.id, lineId, { chord: target.value })
}

const handleAddLine = (): void => {
  editorStore.addChordLyricLine(props.block.id)
}
</script>

<template>
  <section class="chord-editor">
    <div class="editor-header">
      <strong>{{ TEXTS.chordLyricLabel }}块</strong>
      <button type="button" @click="handleAddLine">+ 新增行</button>
    </div>

    <div class="line-list">
      <div v-for="line in block.lines" :key="line.id" class="line-item">
        <label>
          <span>和弦</span>
          <input type="text" :value="getChordValue(line)" @input="handleChordInput(line.id, $event)" />
        </label>

        <label>
          <span>歌词</span>
          <input type="text" :value="getLyricValue(line)" @input="handleLyricInput(line.id, $event)" />
        </label>
      </div>
    </div>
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
</style>
