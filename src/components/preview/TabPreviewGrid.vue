<script setup lang="ts">
import { computed } from 'vue'
import { TEXTS } from '../../constants/texts'
import type { TabBar, TabBlock, TabString } from '../../types'

const COLUMN_COUNT = 16

const props = defineProps<{
  block: TabBlock
}>()
const bars = computed(() => (Array.isArray(props.block.bars) ? props.block.bars : []))

const STRING_LABELS: Record<TabString['stringNumber'], string> = {
  1: 'e',
  2: 'B',
  3: 'G',
  4: 'D',
  5: 'A',
  6: 'E',
}

const getOrderedStrings = (bar: TabBar): TabString[] => {
  return [...bar.strings].sort((a, b) => a.stringNumber - b.stringNumber)
}

const getCellText = (tabString: TabString, columnIndex: number): string => {
  const note = tabString.notes.find((item) => item.columnIndex === columnIndex)
  if (!note || note.fret === null) {
    return '-'
  }

  return String(note.fret)
}
</script>

<template>
  <section class="tab-preview">
    <p class="block-title">{{ TEXTS.tabLabel }}</p>

    <div v-if="bars.length > 0" class="tab-scroll">
      <div class="bars-grid">
        <section v-for="(bar, barIndex) in bars" :key="bar.id" class="bar-group">
          <p class="bar-label">小节 {{ barIndex + 1 }}</p>

          <div class="tab-grid">
            <div v-for="tabString in getOrderedStrings(bar)" :key="tabString.id" class="tab-row">
              <span class="string-label">{{ STRING_LABELS[tabString.stringNumber] }}|</span>
              <div class="cells-row">
                <span v-for="column in COLUMN_COUNT" :key="`${tabString.id}-${column}`" class="cell-text">
                  {{ getCellText(tabString, column - 1) }}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <p v-else class="empty-text">暂无六线谱数据</p>
  </section>
</template>

<style scoped>
.tab-preview {
  display: grid;
  gap: 6px;
}

.block-title {
  margin: 0;
  font-size: 13px;
  color: #4b5563;
}

.tab-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
}

.bars-grid {
  display: flex;
  gap: 12px;
  min-width: fit-content;
}

.bar-group {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px;
  background: #ffffff;
}

.bar-label {
  margin: 0 0 6px;
  font-size: 12px;
  color: #6b7280;
}

.tab-grid {
  display: grid;
  gap: 6px;
  min-width: fit-content;
}

.tab-row {
  display: grid;
  grid-template-columns: 24px auto;
  gap: 6px;
  align-items: center;
  font-family: Menlo, Monaco, Consolas, 'Courier New', monospace;
  font-size: 13px;
  min-width: fit-content;
}

.string-label {
  color: #374151;
  font-weight: 600;
}

.cells-row {
  display: grid;
  grid-template-columns: repeat(16, 26px);
  gap: 0;
}

.cell-text {
  text-align: center;
  border-top: 1px solid #d1d5db;
  border-bottom: 1px solid #d1d5db;
  border-right: 1px solid #d1d5db;
  padding: 3px 0;
  min-height: 22px;
  line-height: 1.1;
}

.cells-row .cell-text:first-child {
  border-left: 1px solid #d1d5db;
}

.empty-text {
  margin: 0;
  color: #9ca3af;
}
</style>
