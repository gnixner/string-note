<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import ChordLyricEditor from '../chord/ChordLyricEditor.vue'
import TabGridEditor from '../tab/TabGridEditor.vue'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { RhythmLyricBlock, SectionBlock } from '../../types'

const props = defineProps<{
  block: SectionBlock
}>()

const editorStore = useEditorStore()
const { document } = storeToRefs(editorStore)

const blockTypeText = computed(() => {
  if (props.block.kind === 'chord-lyric') {
    return `${TEXTS.chordLyricLabel}块`
  }

  if (props.block.kind === 'rhythm-lyric') {
    return '节奏谱块'
  }

  return `${TEXTS.tabLabel}块`
})

const sectionId = computed(() => {
  const section = document.value.sections.find((item) => item.blocks.some((block) => block.id === props.block.id))
  return section?.id ?? null
})

const isRhythmLyricBlock = (block: SectionBlock): block is RhythmLyricBlock => {
  return block.kind === 'rhythm-lyric' && 'beatsPerBar' in block && 'subdivision' in block
}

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
    <section v-else-if="isRhythmLyricBlock(block)" class="rhythm-placeholder">
      <p class="placeholder-title">节奏谱块</p>
      <p class="placeholder-meta">{{ block.beatsPerBar }}/4 · {{ block.beatsPerBar * block.subdivision }} 槽</p>
      <p class="placeholder-meta">小节数：{{ block.bars.length }}</p>
      <p class="placeholder-note">编辑器开发中</p>
    </section>
    <TabGridEditor v-else :block="block" />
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

button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f3f4f6;
  padding: 4px 8px;
  color: #6b7280;
}

.rhythm-placeholder {
  border: 1px dashed #d1d5db;
  border-radius: 6px;
  padding: 8px;
  display: grid;
  gap: 4px;
}

.placeholder-title {
  margin: 0;
  font-weight: 600;
}

.placeholder-meta,
.placeholder-note {
  margin: 0;
  font-size: 13px;
  color: #4b5563;
}
</style>
