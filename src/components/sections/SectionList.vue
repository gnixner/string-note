<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import SectionItem from './SectionItem.vue'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'

const editorStore = useEditorStore()
const { document } = storeToRefs(editorStore)

const sections = computed(() => document.value.sections)

const handleAddSection = (): void => {
  const section = editorStore.addSection()
  editorStore.selectSelection({ kind: 'section', sectionId: section.id })
}
</script>

<template>
  <section class="sections-card">
    <header class="sections-header">
      <h2>{{ TEXTS.sectionsTitle }}（{{ sections.length }}）</h2>
      <button type="button" @click="handleAddSection">+ {{ TEXTS.addSection }}</button>
    </header>

    <p v-if="sections.length === 0" class="empty-text">{{ TEXTS.emptySections }}</p>

    <ul v-else class="section-list">
      <SectionItem v-for="section in sections" :key="section.id" :section="section" />
    </ul>
  </section>
</template>

<style scoped>
.sections-card {
  margin-top: 12px;
}

.sections-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

h2 {
  font-size: 16px;
  margin: 0;
}

.empty-text {
  color: #6b7280;
}

.section-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}

button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f9fafb;
  padding: 6px 10px;
  cursor: pointer;
}
</style>
