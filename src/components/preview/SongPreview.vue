<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import SectionPreview from './SectionPreview.vue'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'

const editorStore = useEditorStore()
const { document, selection } = storeToRefs(editorStore)

const timeSignatureText = computed(() => {
  const signature = document.value.meta.timeSignature
  if (!signature) {
    return '-'
  }

  return `${signature.beatsPerBar}/${signature.beatUnit}`
})

const keyText = computed(() => {
  const keyValue = (document.value.meta.key ?? '').trim()
  return keyValue ? `${keyValue} 调` : '无'
})

const capoText = computed(() => {
  const capoValue = document.value.meta.capo
  return typeof capoValue === 'number' && Number.isFinite(capoValue) ? `${capoValue} 品` : '无'
})

const selectedSectionId = computed(() => {
  if (selection.value.kind !== 'section') {
    return null
  }

  return selection.value.sectionId
})

const sectionsAreaRef = ref<HTMLElement | null>(null)

watch(
  selectedSectionId,
  async (sectionId) => {
    if (!sectionId) {
      return
    }

    await nextTick()
    const target = sectionsAreaRef.value?.querySelector<HTMLElement>(`[data-section-id="${sectionId}"]`)
    if (!target) {
      return
    }

    target.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  },
  { flush: 'post' },
)
</script>

<template>
  <section class="song-preview">
    <header class="song-header">
      <h3>{{ document.meta.title || '未命名曲目' }}</h3>
      <p>{{ TEXTS.songArtist }}：{{ document.meta.artist || '-' }}</p>
      <p>调式：{{ keyText }}</p>
      <p>变调夹：{{ capoText }}</p>
      <p>{{ TEXTS.songTempo }}：{{ document.meta.tempo ?? '-' }}</p>
      <p>{{ TEXTS.beatUnit }}：{{ timeSignatureText }}</p>
    </header>

    <section ref="sectionsAreaRef" class="sections-area">
      <SectionPreview
        v-for="section in document.sections"
        :key="section.id"
        :section="section"
        :is-selected="selectedSectionId === section.id"
      />
      <p v-if="document.sections.length === 0" class="empty-text">暂无段落内容</p>
    </section>
  </section>
</template>

<style scoped>
.song-preview {
  display: grid;
  gap: 12px;
}

.song-header {
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}

h3 {
  margin: 0 0 6px;
  font-size: 20px;
}

p {
  margin: 2px 0;
  color: #4b5563;
}

.sections-area {
  display: grid;
  gap: 10px;
}

.empty-text {
  margin: 0;
  color: #9ca3af;
}
</style>
