<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import SongMetaForm from '../components/meta/SongMetaForm.vue'
import SongPreview from '../components/preview/SongPreview.vue'
import SectionList from '../components/sections/SectionList.vue'
import { TEXTS } from '../constants/texts'
import { useEditorStore } from '../stores/editor'

const editorStore = useEditorStore()
const router = useRouter()
const { document: songDocument, selection } = storeToRefs(editorStore)
const importInputRef = ref<HTMLInputElement | null>(null)

const sanitizedTitle = computed(() => {
  const rawTitle = songDocument.value.meta.title?.trim() ?? ''
  if (!rawTitle) {
    return ''
  }

  return rawTitle
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
})

const handleCreateNewDocument = (): void => {
  const confirmed = window.confirm('确定要新建谱子吗？当前未保存的内容将被覆盖。')
  if (!confirmed) {
    return
  }

  editorStore.resetDocument()
}

const handleExportJson = (): void => {
  const fileNameBase = sanitizedTitle.value || 'string-note-document'
  const fileName = `${fileNameBase}.json`
  const payload = JSON.stringify(songDocument.value, null, 2)

  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const handleImportJsonClick = (): void => {
  importInputRef.value?.click()
}

const handleOpenPreviewPage = (): void => {
  void router.push('/preview')
}

const handleLayoutClick = (event: MouseEvent): void => {
  const target = event.target
  if (!(target instanceof Element)) {
    return
  }

  if (target.closest('[data-section-id]')) {
    return
  }

  if (selection.value.kind !== 'none') {
    editorStore.clearSelection()
  }
}

const handleImportJsonError = (): void => {
  window.alert('JSON 文件格式不正确或不兼容')
}

const normalizeJsonText = (text: string): string => {
  // Strip UTF-8 BOM if present.
  return text.replace(/^\uFEFF/, '')
}

const handleImportJsonChange = (event: Event): void => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) {
    return
  }

  if (file.size === 0) {
    handleImportJsonError()
    target.value = ''
    return
  }

  const reader = new FileReader()

  reader.onload = () => {
    try {
      const rawText = typeof reader.result === 'string' ? reader.result : ''
      const normalizedText = normalizeJsonText(rawText).trim()
      if (!normalizedText) {
        handleImportJsonError()
        return
      }

      const parsed = JSON.parse(normalizedText) as unknown
      const imported = editorStore.replaceDocumentFromUnknown(parsed)
      if (!imported) {
        handleImportJsonError()
      }
    } catch {
      handleImportJsonError()
    } finally {
      target.value = ''
    }
  }

  reader.onerror = () => {
    handleImportJsonError()
    target.value = ''
  }

  reader.readAsText(file)
}

onMounted(() => {
  const hydrated = editorStore.hydrate()
  if (!hydrated) {
    editorStore.persist()
  }
})
</script>

<template>
  <main class="editor-layout" @click="handleLayoutClick">
    <section class="editor-pane">
      <header class="panel-header">
        <h1>{{ TEXTS.editorTitle }}</h1>
        <div class="header-actions">
          <button type="button" class="header-button" @click="handleOpenPreviewPage">打开预览页</button>
          <button type="button" class="header-button" @click="handleImportJsonClick">导入 JSON</button>
          <button type="button" class="header-button" @click="handleExportJson">导出 JSON</button>
          <button type="button" class="header-button" @click="handleCreateNewDocument">新建谱子</button>
        </div>
      </header>

      <input
        ref="importInputRef"
        class="hidden-file-input"
        type="file"
        accept="application/json,.json"
        @change="handleImportJsonChange"
      />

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

.header-actions {
  display: flex;
  gap: 8px;
}

.hidden-file-input {
  display: none;
}

.header-button {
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
