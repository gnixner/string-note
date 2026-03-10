<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import ChordLyricEditor from '../chord/ChordLyricEditor.vue'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { SectionBlock } from '../../types'

const props = defineProps<{
  block: SectionBlock
}>()

const editorStore = useEditorStore()
const { document } = storeToRefs(editorStore)

const blockTypeText = computed(() => {
  if (props.block.kind === 'chord-lyric') {
    return `${TEXTS.chordLyricLabel}块`
  }

  return `${TEXTS.tabLabel}块`
})

const sectionId = computed(() => {
  const section = document.value.sections.find((item) => item.blocks.some((block) => block.id === props.block.id))
  return section?.id ?? null
})

const handleRemoveBlock = (): void => {
  if (!sectionId.value) {
    return
  }

  editorStore.removeBlock(sectionId.value, props.block.id)
}
</script>

<template>
  <li class="block-item">
    <div class="block-header">
      <span>{{ blockTypeText }}</span>
      <button type="button" :disabled="!sectionId" @click="handleRemoveBlock">删除块</button>
    </div>

    <ChordLyricEditor v-if="block.kind === 'chord-lyric'" :block="block" />
    <p v-else class="tab-placeholder">{{ TEXTS.tabLabel }}块编辑器（开发中）</p>
  </li>
</template>

<style scoped>
.block-item {
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 6px 8px;
  display: grid;
  gap: 8px;
}

.block-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tab-placeholder {
  margin: 0;
  color: #6b7280;
}

button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f3f4f6;
  padding: 4px 8px;
  color: #6b7280;
}
</style>
