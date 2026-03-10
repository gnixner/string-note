<script setup lang="ts">
import { computed } from 'vue'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { TabBlock, TabString } from '../../types'

const props = defineProps<{
  block: TabBlock
}>()

const editorStore = useEditorStore()

const COLUMN_COUNT = 16

const firstBar = computed(() => props.block.bars[0] ?? null)

const getCellId = (rowIndex: number, columnIndex: number): string => {
  return `tab-cell-${props.block.id}-${rowIndex}-${columnIndex}`
}

const focusCell = (rowIndex: number, columnIndex: number): void => {
  const target = document.getElementById(getCellId(rowIndex, columnIndex)) as HTMLInputElement | null
  if (!target) {
    return
  }

  target.focus()
  target.select()
}

const findNoteValue = (tabString: TabString, columnIndex: number): string => {
  const note = tabString.notes.find((item) => item.columnIndex === columnIndex)
  if (!note || note.fret === null) {
    return ''
  }

  return String(note.fret)
}

const handleCellInput = (tabString: TabString, columnIndex: number, event: Event): void => {
  const bar = firstBar.value
  if (!bar) {
    return
  }

  const target = event.target as HTMLInputElement
  const raw = target.value.trim()

  if (!raw) {
    editorStore.updateTabNote(props.block.id, bar.id, tabString.id, columnIndex, null)
    return
  }

  if (!/^\d+$/.test(raw)) {
    return
  }

  const fret = Number(raw)
  if (!Number.isInteger(fret) || fret < 0 || fret > 24) {
    return
  }

  editorStore.updateTabNote(props.block.id, bar.id, tabString.id, columnIndex, fret)
}

const handleCellKeydown = (rowIndex: number, columnIndex: number, event: KeyboardEvent): void => {
  if (!firstBar.value) {
    return
  }

  if (event.key === 'ArrowLeft' && columnIndex > 0) {
    event.preventDefault()
    focusCell(rowIndex, columnIndex - 1)
    return
  }

  if (event.key === 'ArrowRight' && columnIndex < COLUMN_COUNT - 1) {
    event.preventDefault()
    focusCell(rowIndex, columnIndex + 1)
    return
  }

  if (event.key === 'ArrowUp' && rowIndex > 0) {
    event.preventDefault()
    focusCell(rowIndex - 1, columnIndex)
    return
  }

  if (event.key === 'ArrowDown' && rowIndex < firstBar.value.strings.length - 1) {
    event.preventDefault()
    focusCell(rowIndex + 1, columnIndex)
  }
}
</script>

<template>
  <section class="tab-editor">
    <div class="editor-header">
      <strong>{{ TEXTS.tabLabel }}块</strong>
      <span>6 弦 × 16 列</span>
    </div>

    <div v-if="firstBar" class="grid-wrapper">
      <div v-for="(tabString, rowIndex) in firstBar.strings" :key="tabString.id" class="string-row">
        <span class="string-label">{{ tabString.stringNumber }}弦</span>

        <div class="cell-row">
          <input
            v-for="column in COLUMN_COUNT"
            :id="getCellId(rowIndex, column - 1)"
            :key="getCellId(rowIndex, column - 1)"
            class="cell-input"
            type="text"
            inputmode="numeric"
            maxlength="2"
            :value="findNoteValue(tabString, column - 1)"
            @input="handleCellInput(tabString, column - 1, $event)"
            @keydown="handleCellKeydown(rowIndex, column - 1, $event)"
          />
        </div>
      </div>
    </div>

    <p v-else class="empty-text">{{ TEXTS.tabLabel }}块暂无小节数据</p>
  </section>
</template>

<style scoped>
.tab-editor {
  display: grid;
  gap: 8px;
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.grid-wrapper {
  display: grid;
  gap: 6px;
}

.string-row {
  display: grid;
  grid-template-columns: 48px 1fr;
  gap: 6px;
  align-items: center;
}

.string-label {
  font-size: 12px;
  color: #4b5563;
}

.cell-row {
  display: grid;
  grid-template-columns: repeat(16, minmax(28px, 1fr));
  gap: 4px;
}

.cell-input {
  width: 100%;
  border: 1px solid #9ca3af;
  border-radius: 4px;
  padding: 4px;
  text-align: center;
  font-size: 12px;
}

.empty-text {
  margin: 0;
  color: #6b7280;
}
</style>
