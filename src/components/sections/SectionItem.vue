<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import SectionBlocks from './SectionBlocks.vue'
import { SECTION_LABELS } from '../../constants/sectionLabels'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { SectionType, SongSection } from '../../types'

const props = defineProps<{
  section: SongSection
}>()

const editorStore = useEditorStore()
const { selection } = storeToRefs(editorStore)

const isSelected = computed(() => {
  return selection.value.kind === 'section' && selection.value.sectionId === props.section.id
})

const removeSectionText = computed(() => TEXTS.addSection.replace('新增', '删除'))
const sectionTypeOptions: SectionType[] = ['intro', 'verse', 'chorus', 'bridge', 'solo', 'outro', 'custom']

const handleSelect = (): void => {
  editorStore.selectSelection({ kind: 'section', sectionId: props.section.id })
}

const handleRemove = (): void => {
  editorStore.removeSection(props.section.id)
}

const handleTitleInput = (event: Event): void => {
  handleSelect()
  const target = event.target as HTMLInputElement
  editorStore.updateSection(props.section.id, { title: target.value })
}

const handleTypeChange = (event: Event): void => {
  handleSelect()
  const target = event.target as HTMLSelectElement
  const nextType = target.value as SectionType
  editorStore.updateSection(props.section.id, { type: nextType })
}
</script>

<template>
  <li :data-section-id="section.id" :class="['section-item', { selected: isSelected }]">
    <div class="section-header">
      <div class="section-main">
        <label class="field-row">
          <span>{{ TEXTS.sectionsTitle }}</span>
          <input :value="section.title" type="text" @focus="handleSelect" @input="handleTitleInput" />
        </label>

        <label class="field-row">
          <span>{{ TEXTS.sectionType }}</span>
          <select :value="section.type" @focus="handleSelect" @change="handleTypeChange">
            <option v-for="type in sectionTypeOptions" :key="type" :value="type">
              {{ SECTION_LABELS[type] }}
            </option>
          </select>
        </label>
      </div>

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
  display: grid;
  gap: 6px;
  flex: 1;
}

.field-row {
  display: grid;
  gap: 4px;
}

.field-row span {
  font-size: 13px;
  color: #4b5563;
}

input,
select {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  padding: 6px 8px;
  background: #ffffff;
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
