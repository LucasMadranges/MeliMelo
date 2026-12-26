<template>
    <ol ref="list">
        <li
            v-for="(item, index) in items"
            :key="index"
            :class="{ dragged: index === from, moving: from !== null }"
            :style="getStyle(index)"
        >
            <FitnessExerciceRow
                :name="item.name"
                :details="describeQuantity(item)"
                :drawing="item.drawing"
                @click="emit('select', index)"
            />
            <button
                type="button"
                class="handle"
                :aria-label="`Déplacer ${item.name}, avec les flèches haut et bas`"
                @pointerdown="start($event, index)"
                @pointermove="drag"
                @pointerup="end"
                @pointercancel="from = null"
                @keydown.up.prevent="moveWithKey(index, index - 1)"
                @keydown.down.prevent="moveWithKey(index, index + 1)"
            >
                <GripVertical :size="20" />
            </button>
        </li>
    </ol>
</template>

<script setup lang="ts">
import { GripVertical } from '@lucide/vue'
import { describeQuantity } from '~/utils/fitness'
import type { ProgrammeExercice } from '~/utils/fitness.type'

const props = defineProps<{
    items: ProgrammeExercice[]
}>()

const emit = defineEmits<{
    move: [from: number, to: number]
    select: [index: number]
}>()

const list = useTemplateRef('list')
const from = ref<number | null>(null)
const offset = ref(0)
let startY = 0
let centers: number[] = []
let height = 0

// Place où tomberait l'exercice si on le lâchait maintenant
const to = computed(() => {
    if (from.value === null) return 0

    const center = centers[from.value]! + offset.value
    const distances = centers.map((value) => Math.abs(value - center))

    return distances.indexOf(Math.min(...distances))
})

const start = (event: PointerEvent, index: number) => {
    const rows = [...list.value!.children].map((row) =>
        row.getBoundingClientRect()
    )

    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    centers = rows.map((row) => row.top + row.height / 2)
    height = rows[index]!.height
    startY = event.clientY
    offset.value = 0
    from.value = index
}

const drag = (event: PointerEvent) => {
    if (from.value !== null) offset.value = event.clientY - startY
}

const end = () => {
    if (from.value !== null && to.value !== from.value) {
        emit('move', from.value, to.value)
    }

    from.value = null
}

const getStyle = (index: number) => {
    if (from.value === null) return undefined
    if (index === from.value) return `translate: 0 ${offset.value}px`

    const isPassed = index > from.value ? index <= to.value : index >= to.value

    if (!isPassed) return undefined

    return `translate: 0 ${index > from.value ? -height : height}px`
}

const moveWithKey = async (index: number, target: number) => {
    if (target < 0 || target >= props.items.length) return

    emit('move', index, target)
    await nextTick()
    list.value?.querySelectorAll<HTMLElement>('.handle')[target]?.focus()
}
</script>

<style scoped>
ol {
    border-radius: var(--radius-card);
    background-color: var(--color-card);
    padding: 4px 16px;
    list-style: none;
}

li {
    display: flex;
    align-items: center;
    background-color: var(--color-card);

    &.moving {
        transition: translate 150ms ease-out;
        user-select: none;
    }

    &.dragged {
        position: relative;
        z-index: 1;
        border-radius: var(--radius-field);
        box-shadow: 0 4px 16px rgb(31 26 20 / 15%);
        transition: none;
    }
}

.handle {
    display: flex;
    flex-shrink: 0;
    border: none;
    background: none;
    padding: 12px;
    margin-right: -12px;
    color: var(--color-text-soft);
    cursor: grab;
    touch-action: none;
}
</style>
