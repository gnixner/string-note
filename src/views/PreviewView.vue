<script setup lang="ts">
import { onMounted } from 'vue'
import SongPreview from '../components/preview/SongPreview.vue'
import { TEXTS } from '../constants/texts'
import { useEditorStore } from '../stores/editor'

const editorStore = useEditorStore()

onMounted(() => {
  const hydrated = editorStore.hydrate()
  if (!hydrated) {
    editorStore.persist()
  }
})
</script>

<template>
  <main class="preview-page">
    <header class="preview-header">
      <h1>{{ TEXTS.previewTitle }}</h1>
    </header>

    <section class="preview-content">
      <SongPreview />
    </section>
  </main>
</template>

<style scoped>
.preview-page {
  height: 100%;
  min-height: 0;
  padding: 16px;
  display: grid;
  gap: 12px;
}

.preview-header h1 {
  margin: 0;
  font-size: 24px;
}

.preview-content {
  min-height: 0;
  overflow-y: auto;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 16px;
  background: #ffffff;
}
</style>
