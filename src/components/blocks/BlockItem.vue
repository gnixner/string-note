<script setup lang="ts">
import { computed } from 'vue'
import { TEXTS } from '../../constants/texts'
import type { SectionBlock } from '../../types'

const props = defineProps<{
  block: SectionBlock
}>()

const blockTypeText = computed(() => {
  if (props.block.kind === 'chord-lyric') {
    return `${TEXTS.chordLyricLabel}块`
  }

  return `${TEXTS.tabLabel}块`
})

const removeText = computed(() => TEXTS.addSection.replace('新增段落', '删除'))
</script>

<template>
  <li class="block-item">
    <span>{{ blockTypeText }}</span>
    <button type="button" disabled>{{ removeText }}</button>
  </li>
</template>

<style scoped>
.block-item {
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 6px 8px;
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
</style>
