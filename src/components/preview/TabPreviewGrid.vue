<script setup lang="ts">
import { computed } from 'vue'
import { TEXTS } from '../../constants/texts'
import type { TabBlock, TabString } from '../../types'

const COLUMN_COUNT = 16

const props = defineProps<{
  block: TabBlock
}>()

const STRING_LABELS: Record<TabString['stringNumber'], string> = {
  1: 'e',
  2: 'B',
  3: 'G',
  4: 'D',
  5: 'A',
  6: 'E',
}

const firstBar = computed(() => props.block.bars[0] ?? null)

const orderedStrings = computed(() => {
  if (!firstBar.value) {
    return [] as TabString[]
  }

  return [...firstBar.value.strings].sort((a, b) => a.stringNumber - b.stringNumber)
})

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

    <div v-if="firstBar" class="tab-scroll">
      <div class="tab-grid">
        <div v-for="tabString in orderedStrings" :key="tabString.id" class="tab-row">
          <span class="string-label">{{ STRING_LABELS[tabString.stringNumber] }}|</span>
          <div class="cells-row">
            <span v-for="column in COLUMN_COUNT" :key="`${tabString.id}-${column}`" class="cell-text">
              {{ getCellText(tabString, column - 1) }}
            </span>
          </div>
        </div>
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

.tab-grid {
  display: grid;
  gap: 6px;
  min-width: fit-content;
}

.tab-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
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
