<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { RhythmLyricBlock } from '../../types'

const props = defineProps<{
  block: RhythmLyricBlock
}>()

const bars = computed(() => (Array.isArray(props.block.bars) ? props.block.bars : []))

const FOCUS_RHYTHM_SLOT_EVENT = 'string-note:focus-rhythm-slot'
const ACTIVATE_RHYTHM_SLOT_EVENT = 'string-note:activate-rhythm-slot'

type ActivateRhythmSlotPayload = {
  blockId?: unknown
  barId?: unknown
  slotId?: unknown
}

const activeSlotKey = ref<string | null>(null)

const getSlotKey = (barId: string, slotId: string): string => `${barId}:${slotId}`

const isActiveSlot = (barId: string, slotId: string): boolean => {
  return activeSlotKey.value === getSlotKey(barId, slotId)
}

const handleActivateSlot = (event: Event): void => {
  const customEvent = event as CustomEvent<ActivateRhythmSlotPayload>
  const payload = customEvent.detail
  if (
    !payload ||
    payload.blockId !== props.block.id ||
    typeof payload.barId !== 'string' ||
    typeof payload.slotId !== 'string'
  ) {
    return
  }

  activeSlotKey.value = getSlotKey(payload.barId, payload.slotId)
}

const handleSlotClick = (barId: string, slotId: string): void => {
  activeSlotKey.value = getSlotKey(barId, slotId)
  window.dispatchEvent(
    new CustomEvent(FOCUS_RHYTHM_SLOT_EVENT, {
      detail: {
        blockId: props.block.id,
        barId,
        slotId,
      },
    }),
  )
}

onMounted(() => {
  window.addEventListener(ACTIVATE_RHYTHM_SLOT_EVENT, handleActivateSlot as EventListener)
})

onBeforeUnmount(() => {
  window.removeEventListener(ACTIVATE_RHYTHM_SLOT_EVENT, handleActivateSlot as EventListener)
})
</script>

<template>
  <section class="rhythm-preview">
    <div v-if="bars.length > 0" class="rhythm-scroll">
      <div class="bars-row">
        <section v-for="(bar, barIndex) in bars" :key="bar.id" class="bar-group">
          <p class="bar-label">小节 {{ barIndex + 1 }}</p>

          <div class="slots-row">
            <div
              v-for="slot in bar.slots"
              :key="slot.id"
              :class="['slot-cell', { active: isActiveSlot(bar.id, slot.id) }]"
              role="button"
              tabindex="0"
              @click="handleSlotClick(bar.id, slot.id)"
            >
              <p class="slot-chord">{{ slot.chord || '\u00A0' }}</p>
              <p class="slot-lyric">{{ slot.lyric || '\u00A0' }}</p>
            </div>
          </div>
        </section>
      </div>
    </div>

    <p v-else class="empty-text">暂无节奏谱数据</p>
  </section>
</template>

<style scoped>
.rhythm-preview {
  display: grid;
  gap: 6px;
}

.rhythm-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
}

.bars-row {
  display: flex;
  gap: 12px;
  min-width: fit-content;
}

.bar-group {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 8px;
  background: #ffffff;
  display: grid;
  gap: 6px;
}

.bar-label {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
}

.slots-row {
  display: flex;
  min-width: fit-content;
}

.slot-cell {
  width: 58px;
  border-top: 1px solid #d1d5db;
  border-bottom: 1px solid #d1d5db;
  border-right: 1px solid #d1d5db;
  padding: 4px 2px;
  display: grid;
  gap: 2px;
  background: #ffffff;
  cursor: pointer;
  transition: background-color 0.14s ease, box-shadow 0.14s ease;
}

.slot-cell:hover {
  background: #f8fafc;
  box-shadow: inset 0 0 0 1px rgba(147, 197, 253, 0.6);
}

.slot-cell.active {
  background: #eff6ff;
  box-shadow: inset 0 0 0 1px rgba(96, 165, 250, 0.9);
}

.slots-row .slot-cell:first-child {
  border-left: 1px solid #d1d5db;
}

.slot-chord,
.slot-lyric {
  margin: 0;
  min-height: 18px;
  line-height: 1.2;
  text-align: center;
  font-family: Menlo, Monaco, Consolas, 'Courier New', monospace;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.slot-chord {
  font-weight: 600;
  color: #111827;
}

.slot-lyric {
  color: #4b5563;
}

.empty-text {
  margin: 0;
  color: #9ca3af;
  font-size: 12px;
}
</style>
