<script setup lang="ts">
import { onMounted } from 'vue'
import SongMetaForm from '../components/meta/SongMetaForm.vue'
import SongPreview from '../components/preview/SongPreview.vue'
import SectionList from '../components/sections/SectionList.vue'
import { TEXTS } from '../constants/texts'
import { useEditorStore } from '../stores/editor'

const editorStore = useEditorStore()

const handleCreateNewDocument = (): void => {
  const confirmed = window.confirm('确定要新建谱子吗？当前未保存的内容将被覆盖。')
  if (!confirmed) {
    return
  }

  editorStore.resetDocument()
}

onMounted(() => {
  const hydrated = editorStore.hydrate()
  if (!hydrated) {
    editorStore.persist()
  }
})
</script>

<template>
  <main class="editor-layout">
    <section class="editor-pane">
      <header class="panel-header">
        <h1>{{ TEXTS.editorTitle }}</h1>
        <button type="button" class="new-doc-button" @click="handleCreateNewDocument">新建谱子</button>
      </header>

      <SongMetaForm />
      <SectionList />
    </section>

    <aside class="preview-pane">
      <h2>{{ TEXTS.previewTitle }}</h2>
      <SongPreview />
    </aside>
  </main>
</template>

<style scoped>
.editor-layout {
  display: flex;
  gap: 16px;
  padding: 16px;
  height: 100%;
  min-height: 0;
}

.editor-pane,
.preview-pane {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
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

.new-doc-button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f9fafb;
  padding: 6px 10px;
  cursor: pointer;
}

@media (max-width: 960px) {
  .editor-layout {
    flex-direction: column;
  }
}
</style>
