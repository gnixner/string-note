<script setup lang="ts">
import { computed } from 'vue'
import BlockItem from '../blocks/BlockItem.vue'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { SongSection } from '../../types'

const props = defineProps<{
  section: SongSection
}>()

const editorStore = useEditorStore()

const blocks = computed(() => props.section.blocks)

const handleAddChordLyricBlock = (): void => {
  editorStore.addChordLyricBlock(props.section.id)
}

const handleAddTabBlock = (): void => {
  editorStore.addTabBlock(props.section.id)
}

const handleAddRhythmLyricBlock = (): void => {
  editorStore.addRhythmLyricBlock(props.section.id)
}
</script>

<template>
  <section class="blocks-card">
    <div class="entry-group">
      <p class="entry-title">主入口</p>
      <div class="blocks-actions">
        <button type="button" @click="handleAddChordLyricBlock">+ {{ TEXTS.addChordLyricBlock }}</button>
      </div>
    </div>

    <div class="entry-group">
      <p class="entry-title">高级功能</p>
      <div class="blocks-actions">
        <button type="button" @click="handleAddTabBlock">+ {{ TEXTS.addTabBlock }}</button>
      </div>
    </div>

    <div class="entry-group entry-group-experimental">
      <p class="entry-title">实验功能</p>
      <div class="blocks-actions">
        <button type="button" @click="handleAddRhythmLyricBlock">+ 节奏谱块（实验）</button>
      </div>
    </div>

    <ul v-if="blocks.length > 0" class="block-list">
      <BlockItem v-for="block in blocks" :key="block.id" :block="block" />
    </ul>
  </section>
</template>

<style scoped>
.blocks-card {
  margin-top: 8px;
  border-top: 1px dashed #d1d5db;
  padding-top: 8px;
  display: grid;
  gap: 8px;
}

.entry-group {
  display: grid;
  gap: 6px;
}

.entry-group-experimental .entry-title {
  color: #92400e;
}

.entry-title {
  margin: 0;
  font-size: 12px;
  color: #4b5563;
}

.blocks-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.block-list {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
  display: grid;
  gap: 6px;
}

button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f9fafb;
  padding: 6px 10px;
  cursor: pointer;
}
</style>
