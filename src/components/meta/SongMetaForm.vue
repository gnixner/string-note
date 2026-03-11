<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { TEXTS } from '../../constants/texts'
import { useEditorStore } from '../../stores/editor'
import type { TimeSignature } from '../../types'

const editorStore = useEditorStore()
const { document } = storeToRefs(editorStore)
const targetKey = ref('')
const TARGET_KEY_OPTIONS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

const createDefaultTimeSignature = (): TimeSignature => ({
  beatsPerBar: 4,
  beatUnit: 4,
})

const updateTimeSignature = (patch: Partial<TimeSignature>): void => {
  const current = document.value.meta.timeSignature ?? createDefaultTimeSignature()
  editorStore.updateMeta({
    timeSignature: {
      ...current,
      ...patch,
    },
  })
}

const onTitleInput = (event: Event): void => {
  const target = event.target as HTMLInputElement
  editorStore.updateMeta({ title: target.value })
}

const onArtistInput = (event: Event): void => {
  const target = event.target as HTMLInputElement
  editorStore.updateMeta({ artist: target.value })
}

const onTempoInput = (event: Event): void => {
  const target = event.target as HTMLInputElement
  const value = target.value.trim()

  if (!value) {
    editorStore.updateMeta({ tempo: undefined })
    return
  }

  const parsed = Number(value)
  editorStore.updateMeta({ tempo: Number.isFinite(parsed) ? parsed : undefined })
}

const onKeyInput = (event: Event): void => {
  const target = event.target as HTMLInputElement
  editorStore.updateMeta({ key: target.value })
}

const onCapoInput = (event: Event): void => {
  const target = event.target as HTMLInputElement
  const value = target.value.trim()
  if (!value) {
    editorStore.updateMeta({ capo: null })
    return
  }

  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) {
    return
  }

  editorStore.updateMeta({ capo: Math.floor(parsed) })
}

const handleTransposeChords = (): void => {
  const fromKey = document.value.meta.key.trim()
  const toKey = targetKey.value.trim()

  if (!fromKey) {
    window.alert('请先填写当前调式后再转调。')
    return
  }

  if (!toKey) {
    window.alert('请先选择目标调式。')
    return
  }

  if (fromKey === toKey) {
    window.alert('当前调式与目标调式一致，无需转调。')
    return
  }

  const confirmed = window.confirm(`确定要将曲谱中的和弦从 ${fromKey} 调转为 ${toKey} 调吗？`)
  if (!confirmed) {
    return
  }

  const result = editorStore.transposeChordsByKeys(fromKey, toKey)
  if (result.ok) {
    return
  }

  if (result.reason === 'missing-from-key') {
    window.alert('缺少当前调式，无法执行转调。')
    return
  }

  if (result.reason === 'missing-to-key') {
    window.alert('缺少目标调式，无法执行转调。')
    return
  }

  if (result.reason === 'invalid-key') {
    window.alert('调式格式无法识别，请使用如 C、D、F#。')
    return
  }

  if (result.reason === 'same-key') {
    window.alert('当前调式与旧调式一致，无需转调。')
    return
  }
}

const onBeatsPerBarInput = (event: Event): void => {
  const target = event.target as HTMLInputElement
  const parsed = Number(target.value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return
  }

  updateTimeSignature({ beatsPerBar: Math.floor(parsed) })
}

const onBeatUnitChange = (event: Event): void => {
  const target = event.target as HTMLSelectElement
  const parsed = Number(target.value)
  if (parsed !== 2 && parsed !== 4 && parsed !== 8 && parsed !== 16) {
    return
  }

  updateTimeSignature({ beatUnit: parsed })
}
</script>

<template>
  <section class="meta-card">
    <h2>{{ TEXTS.songMetaTitle }}</h2>

    <label class="field-row">
      <span>{{ TEXTS.songTitle }}</span>
      <input type="text" :value="document.meta.title" @input="onTitleInput" />
    </label>

    <label class="field-row">
      <span>{{ TEXTS.songArtist }}</span>
      <input type="text" :value="document.meta.artist" @input="onArtistInput" />
    </label>

    <label class="field-row">
      <span>当前调式</span>
      <input type="text" :value="document.meta.key" @input="onKeyInput" />
    </label>

    <label class="field-row">
      <span>目标调式</span>
      <select v-model="targetKey">
        <option value="">请选择目标调式</option>
        <option v-for="keyOption in TARGET_KEY_OPTIONS" :key="keyOption" :value="keyOption">
          {{ keyOption }}
        </option>
      </select>
    </label>

    <div class="field-row">
      <button type="button" @click="handleTransposeChords">转调和弦</button>
    </div>

    <label class="field-row">
      <span>变调夹</span>
      <input type="number" min="0" :value="document.meta.capo ?? ''" @input="onCapoInput" />
    </label>

    <label class="field-row">
      <span>{{ TEXTS.songTempo }}</span>
      <input type="number" min="0" :value="document.meta.tempo ?? ''" @input="onTempoInput" />
    </label>

    <div class="field-row grouped">
      <label>
        <span>{{ TEXTS.beatsPerBar }}</span>
        <input
          type="number"
          min="1"
          :value="document.meta.timeSignature?.beatsPerBar ?? 4"
          @input="onBeatsPerBarInput"
        />
      </label>

      <label>
        <span>{{ TEXTS.beatUnit }}</span>
        <select :value="document.meta.timeSignature?.beatUnit ?? 4" @change="onBeatUnitChange">
          <option :value="2">2</option>
          <option :value="4">4</option>
          <option :value="8">8</option>
          <option :value="16">16</option>
        </select>
      </label>
    </div>
  </section>
</template>

<style scoped>
.meta-card {
  margin-top: 12px;
}

h2 {
  font-size: 16px;
  margin: 0 0 8px;
}

.field-row {
  display: grid;
  gap: 6px;
  margin-bottom: 10px;
}

.field-row.grouped {
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

label span {
  font-size: 13px;
  color: #4b5563;
}

input,
select {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  padding: 6px 8px;
  background: #ffffff;
}

button {
  border: 1px solid #9ca3af;
  border-radius: 6px;
  background: #f9fafb;
  padding: 6px 10px;
  cursor: pointer;
}
</style>
