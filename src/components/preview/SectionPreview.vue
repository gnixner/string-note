<script setup lang="ts">
import { useEditorStore } from '../../stores/editor'
import { SECTION_LABELS } from '../../constants/sectionLabels'
import ChordLyricPreview from './ChordLyricPreview.vue'
import TabPreviewGrid from './TabPreviewGrid.vue'
import type { RhythmLyricBlock, SectionBlock, SongSection } from '../../types'

defineProps<{
  section: SongSection
  isSelected?: boolean
}>()

const editorStore = useEditorStore()

const handleSelectSection = (sectionId: string): void => {
  editorStore.selectSelection({ kind: 'section', sectionId })
}

const isRhythmLyricBlock = (block: SectionBlock): block is RhythmLyricBlock => {
  return block.kind === 'rhythm-lyric' && 'beatsPerBar' in block && 'subdivision' in block
}
</script>

<template>
  <section
    :data-section-id="section.id"
    :class="['section-preview', { selected: isSelected }]"
    @click="handleSelectSection(section.id)"
  >
    <h3>
      {{ SECTION_LABELS[section.type] }}
      <span>· {{ section.title }}</span>
    </h3>

    <div class="blocks-list">
      <div v-for="block in section.blocks" :key="block.id" class="block-preview-item">
        <ChordLyricPreview v-if="block.kind === 'chord-lyric'" :block="block" :section-id="section.id" />
        <TabPreviewGrid v-else-if="block.kind === 'tab'" :block="block" />
        <section v-else-if="isRhythmLyricBlock(block)" class="rhythm-preview-placeholder">
          <p class="preview-title">节奏谱预览（开发中）</p>
          <p class="preview-meta">
            {{ block.beatsPerBar }}/4 · {{ block.beatsPerBar * block.subdivision }} 槽 · {{ block.bars.length }} 小节
          </p>
        </section>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section-preview {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 10px;
  display: grid;
  gap: 8px;
}

.section-preview.selected {
  border-color: #60a5fa;
  background: #eff6ff;
}

h3 {
  margin: 0;
  font-size: 16px;
}

h3 span {
  font-weight: 400;
  color: #6b7280;
}

.blocks-list {
  display: grid;
  gap: 8px;
}

.block-preview-item {
  border-left: 2px solid #e5e7eb;
  padding-left: 8px;
}

.rhythm-preview-placeholder {
  border: 1px dashed #d1d5db;
  border-radius: 6px;
  padding: 8px;
  display: grid;
  gap: 4px;
}

.preview-title {
  margin: 0;
  font-size: 13px;
  color: #374151;
}

.preview-meta {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
}
</style>
