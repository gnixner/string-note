<script setup lang="ts">
import { computed } from 'vue'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { TabBlock, TabString } from '../../types'

const props = defineProps<{
  block: TabBlock
}>()

const editorStore = useEditorStore()
const bars = computed(() => (Array.isArray(props.block.bars) ? props.block.bars : []))

const COLUMN_COUNT = 16
const STRING_COUNT = 6

const getCellId = (barId: string, rowIndex: number, columnIndex: number): string => {
  return `tab-cell-${props.block.id}-${barId}-${rowIndex}-${columnIndex}`
}

const focusCell = (barId: string, rowIndex: number, columnIndex: number): void => {
  const target = document.getElementById(getCellId(barId, rowIndex, columnIndex)) as HTMLInputElement | null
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

const handleCellInput = (barId: string, stringId: string, columnIndex: number, event: Event): void => {
  const target = event.target as HTMLInputElement
  const raw = target.value.trim()

  if (!raw) {
    // Empty input means clear this grid slot note.
    editorStore.updateTabNote(props.block.id, barId, stringId, columnIndex, null)
    return
  }

  if (!/^\d+$/.test(raw)) {
    return
  }

  const fret = Number(raw)
  if (!Number.isInteger(fret) || fret < 0 || fret > 24) {
    return
  }

  editorStore.updateTabNote(props.block.id, barId, stringId, columnIndex, fret)
}

const handleCellKeydown = (barId: string, rowIndex: number, columnIndex: number, event: KeyboardEvent): void => {
  // Basic arrow navigation keeps editing inside the 6 x 16 grid.
  if (event.key === 'ArrowLeft' && columnIndex > 0) {
    event.preventDefault()
    focusCell(barId, rowIndex, columnIndex - 1)
    return
  }

  if (event.key === 'ArrowRight' && columnIndex < COLUMN_COUNT - 1) {
    event.preventDefault()
    focusCell(barId, rowIndex, columnIndex + 1)
    return
  }

  if (event.key === 'ArrowUp' && rowIndex > 0) {
    event.preventDefault()
    focusCell(barId, rowIndex - 1, columnIndex)
    return
  }

  if (event.key === 'ArrowDown' && rowIndex < STRING_COUNT - 1) {
    event.preventDefault()
    focusCell(barId, rowIndex + 1, columnIndex)
  }
}

const handleAddBar = (): void => {
  const compatibleStore = editorStore as typeof editorStore & {
    addTabbar?: (blockId: string) => unknown
  }

  // Keep compatibility with historical naming (`addTabbar`).
  const addTabBarAction =
    typeof compatibleStore.addTabBar === 'function' ? compatibleStore.addTabBar : compatibleStore.addTabbar

  if (typeof addTabBarAction === 'function') {
    addTabBarAction(props.block.id)
  }
}
</script>

<template>
  <section class="tab-editor">
    <div class="editor-header">
      <strong>{{ TEXTS.tabLabel }}块</strong>
      <span>6 弦 × 16 列 / 小节</span>
    </div>

    <div v-if="bars.length > 0" class="bars-wrapper">
      <section v-for="(bar, barIndex) in bars" :key="bar.id" class="bar-editor">
        <p class="bar-title">小节 {{ barIndex + 1 }}</p>

        <div class="grid-wrapper">
          <div v-for="(tabString, rowIndex) in bar.strings" :key="tabString.id" class="string-row">
            <span class="string-label">{{ tabString.stringNumber }}弦</span>

            <div class="cell-row">
              <input
                v-for="column in COLUMN_COUNT"
                :id="getCellId(bar.id, rowIndex, column - 1)"
                :key="getCellId(bar.id, rowIndex, column - 1)"
                class="cell-input"
                type="text"
                inputmode="numeric"
                maxlength="2"
                :value="findNoteValue(tabString, column - 1)"
                @input="handleCellInput(bar.id, tabString.id, column - 1, $event)"
                @keydown="handleCellKeydown(bar.id, rowIndex, column - 1, $event)"
              />
            </div>
          </div>
        </div>
      </section>
    </div>

    <p v-else class="empty-text">{{ TEXTS.tabLabel }}块暂无小节数据</p>

    <div class="editor-actions">
      <button type="button" @click="handleAddBar">+ 新增小节</button>
    </div>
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

.bars-wrapper {
  display: grid;
  gap: 10px;
}

.bar-editor {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px;
  display: grid;
  gap: 8px;
}

.bar-title {
  margin: 0;
  font-size: 13px;
  color: #4b5563;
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

.editor-actions {
  display: flex;
  justify-content: flex-start;
}

button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f9fafb;
  padding: 6px 10px;
  cursor: pointer;
}

.empty-text {
  margin: 0;
  color: #6b7280;
}
</style>
