<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '../../stores/editor'
import type { RhythmLyricBlock } from '../../types'

const props = defineProps<{
  block: RhythmLyricBlock
}>()

const editorStore = useEditorStore()

const totalSlots = computed(() => {
  const beatsPerBar = Math.max(1, Math.floor(props.block.beatsPerBar))
  const subdivision = Math.max(1, Math.floor(props.block.subdivision))
  return beatsPerBar * subdivision
})

const bars = computed(() => (Array.isArray(props.block.bars) ? props.block.bars : []))

const handleChordInput = (barId: string, slotId: string, event: Event): void => {
  const target = event.target as HTMLInputElement
  editorStore.updateRhythmSlot(props.block.id, barId, slotId, { chord: target.value })
}

const handleLyricInput = (barId: string, slotId: string, event: Event): void => {
  const target = event.target as HTMLInputElement
  editorStore.updateRhythmSlot(props.block.id, barId, slotId, { lyric: target.value })
}

const handleAddBar = (): void => {
  editorStore.addRhythmBar(props.block.id)
}
</script>

<template>
  <section class="rhythm-editor">
    <header class="editor-header">
      <strong>节奏谱块</strong>
      <span>{{ props.block.beatsPerBar }}/4 · {{ totalSlots }} 槽 / 小节</span>
    </header>

    <div v-if="bars.length > 0" class="bars-list">
      <section v-for="(bar, barIndex) in bars" :key="bar.id" class="bar-card">
        <p class="bar-title">小节 {{ barIndex + 1 }}</p>

        <div class="slots-grid">
          <div v-for="slot in bar.slots" :key="slot.id" class="slot-card">
            <p class="slot-index">槽位 {{ slot.index + 1 }}</p>

            <label class="slot-field">
              <span>和弦</span>
              <input type="text" :value="slot.chord" @input="handleChordInput(bar.id, slot.id, $event)" />
            </label>

            <label class="slot-field">
              <span>歌词</span>
              <input type="text" :value="slot.lyric" @input="handleLyricInput(bar.id, slot.id, $event)" />
            </label>
          </div>
        </div>
      </section>
    </div>

    <p v-else class="empty-text">暂无节奏小节数据</p>

    <footer class="editor-actions">
      <button type="button" @click="handleAddBar">+ 新增小节</button>
    </footer>
  </section>
</template>

<style scoped>
.rhythm-editor {
  display: grid;
  gap: 10px;
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.editor-header span {
  font-size: 12px;
  color: #4b5563;
}

.bars-list {
  display: grid;
  gap: 10px;
}

.bar-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px;
  display: grid;
  gap: 8px;
}

.bar-title {
  margin: 0;
  font-size: 13px;
  color: #374151;
}

.slots-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.slot-card {
  border: 1px dashed #d1d5db;
  border-radius: 6px;
  padding: 6px;
  display: grid;
  gap: 6px;
}

.slot-index {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
}

.slot-field {
  display: grid;
  gap: 4px;
}

.slot-field span {
  font-size: 12px;
  color: #4b5563;
}

.slot-field input {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  padding: 4px 6px;
  font-size: 13px;
}

.editor-actions {
  display: flex;
}

.editor-actions button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f9fafb;
  padding: 6px 10px;
  cursor: pointer;
}

.empty-text {
  margin: 0;
  color: #9ca3af;
}

@media (max-width: 960px) {
  .slots-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
