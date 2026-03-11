<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import SectionBlocks from './SectionBlocks.vue'
import { SECTION_LABELS } from '../../constants/sectionLabels'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { SongSection } from '../../types'

const props = defineProps<{
  section: SongSection
}>()

const editorStore = useEditorStore()
const { selection } = storeToRefs(editorStore)

const isSelected = computed(() => {
  return selection.value.kind === 'section' && selection.value.sectionId === props.section.id
})

const removeSectionText = computed(() => TEXTS.addSection.replace('新增', '删除'))

const handleSelect = (): void => {
  editorStore.selectSelection({ kind: 'section', sectionId: props.section.id })
}

const handleRemove = (): void => {
  editorStore.removeSection(props.section.id)
}
</script>

<template>
  <li :data-section-id="section.id" :class="['section-item', { selected: isSelected }]">
    <div class="section-header">
      <button type="button" class="section-main" @click="handleSelect">
        <p><strong>{{ TEXTS.sectionsTitle }}：{{ section.title }}</strong></p>
        <p>{{ TEXTS.sectionType }}：{{ SECTION_LABELS[section.type] }}</p>
      </button>

      <button type="button" class="remove-button" @click="handleRemove">{{ removeSectionText }}</button>
    </div>

    <SectionBlocks :section="section" />
  </li>
</template>

<style scoped>
.section-item {
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 8px;
  display: grid;
  gap: 8px;
}

.section-item.selected {
  border-color: #2563eb;
  background: #eff6ff;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.section-main {
  border: none;
  background: transparent;
  text-align: left;
  padding: 0;
  margin: 0;
  cursor: pointer;
  flex: 1;
}

.section-main p {
  margin: 0 0 4px;
}

.remove-button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f9fafb;
  padding: 6px 10px;
  cursor: pointer;
  white-space: nowrap;
}
</style>
