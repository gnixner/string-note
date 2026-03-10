<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SongPreview from '../components/preview/SongPreview.vue'
import { useEditorStore } from '../stores/editor'

const editorStore = useEditorStore()
const router = useRouter()

const handleBackToEditor = (): void => {
  void router.push('/')
}

const handlePrint = (): void => {
  window.print()
}

onMounted(() => {
  const hydrated = editorStore.hydrate()
  if (!hydrated) {
    editorStore.persist()
  }
})
</script>

<template>
  <main class="preview-page">
    <header class="preview-toolbar no-print">
      <h1>谱面预览</h1>
      <div class="toolbar-actions">
        <button type="button" class="toolbar-button" @click="handleBackToEditor">返回编辑</button>
        <button type="button" class="toolbar-button primary" @click="handlePrint">打印谱面</button>
      </div>
    </header>

    <section class="preview-shell">
      <section class="preview-content">
        <SongPreview />
      </section>
    </section>
  </main>
</template>

<style scoped>
.preview-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: #f3f4f6;
}

.preview-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.preview-toolbar h1 {
  margin: 0;
  font-size: 22px;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.toolbar-button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #ffffff;
  padding: 6px 10px;
  cursor: pointer;
}

.toolbar-button.primary {
  border-color: #2563eb;
  color: #1d4ed8;
}

.preview-shell {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  justify-content: center;
}

.preview-content {
  width: 100%;
  max-width: 900px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 20px;
  background: #ffffff;
  line-height: 1.6;
}
</style>
