<script setup lang="ts">
import { onMounted } from 'vue'
import SongMetaForm from '../components/meta/SongMetaForm.vue'
import SongPreview from '../components/preview/SongPreview.vue'
import SectionList from '../components/sections/SectionList.vue'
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
  <main class="editor-page">
    <section class="editor-panel">
      <header class="panel-header">
        <h1>{{ TEXTS.editorTitle }}</h1>
      </header>

      <SongMetaForm />
      <SectionList />
    </section>

    <aside class="preview-panel">
      <h2>{{ TEXTS.previewTitle }}</h2>
      <SongPreview />
    </aside>
  </main>
</template>

<style scoped>
.editor-page {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  padding: 16px;
}

.editor-panel,
.preview-panel {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 16px;
  background: #ffffff;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

h1 {
  font-size: 24px;
  margin: 0;
}

h2 {
  font-size: 16px;
  margin: 0 0 8px;
}

@media (max-width: 960px) {
  .editor-page {
    grid-template-columns: 1fr;
  }
}
</style>
