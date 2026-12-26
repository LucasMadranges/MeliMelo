<template>
    <!-- Hors du formulaire qui l'ouvre, pour ne pas l'envoyer par erreur -->
    <Teleport to="body">
        <UiDialog v-model:open="open" title="Recadrer la photo">
            <template v-if="image">
                <div
                    class="zone"
                    tabindex="0"
                    role="group"
                    aria-label="Photo à recadrer, déplaçable avec les flèches"
                    @pointerdown="startMove"
                    @pointermove="move"
                    @pointerup="endMove"
                    @pointercancel="endMove"
                    @keydown="moveWithKeys"
                >
                    <div ref="circle" class="circle">
                        <img
                            :src="image.src"
                            alt=""
                            draggable="false"
                            :style="photoStyle"
                        />
                    </div>
                </div>

                <div class="zoom">
                    <ZoomOut :size="20" aria-hidden="true" />
                    <input
                        type="range"
                        aria-label="Zoom"
                        min="1"
                        :max="MAX_ZOOM"
                        step="0.01"
                        :value="crop.zoom"
                        :style="{ '--progress': progress }"
                        @input="zoom"
                    />
                    <ZoomIn :size="20" aria-hidden="true" />
                </div>

                <p>
                    Glisse la photo pour la déplacer, pince ou utilise le
                    curseur pour zoomer.
                </p>

                <div class="actions">
                    <UiButton @click="emit('validate', crop)">
                        Utiliser cette photo
                    </UiButton>
                    <UiButton look="secondary" @click="open = false">
                        Annuler
                    </UiButton>
                </div>
            </template>
        </UiDialog>
    </Teleport>
</template>

<script setup lang="ts">
import { ZoomIn, ZoomOut } from '@lucide/vue'

const props = defineProps<{
    image: HTMLImageElement | null
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
    validate: [crop: Crop]
}>()

const KEY_MOVES: Record<string, [number, number]> = {
    ArrowLeft: [-0.02, 0],
    ArrowRight: [0.02, 0],
    ArrowUp: [0, -0.02],
    ArrowDown: [0, 0.02],
}

const circle = useTemplateRef('circle')
const crop = ref({ ...startCrop })
// Doigts posés sur la photo
const pointers = new Map<number, { x: number; y: number }>()

const photo = computed(() => ({
    width: props.image?.naturalWidth ?? 1,
    height: props.image?.naturalHeight ?? 1,
}))

const photoStyle = computed(() => {
    const { width, height } = getCropSize(photo.value, crop.value.zoom)

    return {
        width: `${width * 100}%`,
        height: `${height * 100}%`,
        left: `${(crop.value.x + 0.5) * 100}%`,
        top: `${(crop.value.y + 0.5) * 100}%`,
    }
})

const progress = computed(
    () => `${((crop.value.zoom - 1) / (MAX_ZOOM - 1)) * 100}%`
)

watch(open, () => {
    crop.value = { ...startCrop }
    pointers.clear()
})

// Écart entre deux doigts
const getGap = () => {
    const [first, second] = [...pointers.values()]

    return first && second
        ? Math.hypot(first.x - second.x, first.y - second.y)
        : 0
}

const startMove = (event: PointerEvent) => {
    const zone = event.currentTarget as HTMLElement
    zone.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
}

const move = (event: PointerEvent) => {
    const previous = pointers.get(event.pointerId)
    if (!previous) return

    const previousGap = getGap()
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const gap = getGap()

    if (previousGap && gap) {
        crop.value = zoomCrop(
            photo.value,
            crop.value,
            (crop.value.zoom * gap) / previousGap
        )
    }

    // À deux doigts, chacun compte pour la moitié du déplacement
    const size = circle.value!.clientWidth * pointers.size
    crop.value = moveCrop(
        photo.value,
        crop.value,
        (event.clientX - previous.x) / size,
        (event.clientY - previous.y) / size
    )
}

const endMove = (event: PointerEvent) => {
    pointers.delete(event.pointerId)
}

const moveWithKeys = (event: KeyboardEvent) => {
    const keyMove = KEY_MOVES[event.key]
    if (!keyMove) return

    event.preventDefault()
    crop.value = moveCrop(photo.value, crop.value, ...keyMove)
}

const zoom = (event: Event) => {
    const { value } = event.target as HTMLInputElement
    crop.value = zoomCrop(photo.value, crop.value, Number(value))
}
</script>

<style scoped>
.zone {
    align-self: center;
    border-radius: var(--radius-card);
    background-color: var(--color-soft);
    padding: 12px;
    width: 100%;
    /* Laisse voir les boutons sur un petit écran */
    max-width: 45dvh;
    aspect-ratio: 1;
    overflow: hidden;
    cursor: grab;
    touch-action: none;
    user-select: none;

    &:active {
        cursor: grabbing;
    }
}

.circle {
    position: relative;
    width: 100%;
    height: 100%;

    img {
        position: absolute;
        max-width: none;
        translate: -50% -50%;
        pointer-events: none;
    }

    /* Assombrit ce qui ne sera pas gardé */
    &::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 50%;
        box-shadow:
            0 0 0 2px white,
            0 0 0 100vmax rgb(31 26 20 / 55%);
        pointer-events: none;
    }
}

.zoom {
    display: flex;
    align-items: center;
    gap: 12px;

    input {
        flex: 1;
        appearance: none;
        border-radius: var(--radius-round);
        background: linear-gradient(
                to right,
                var(--color-black) var(--progress),
                var(--color-border) var(--progress)
            )
            center / 100% 4px no-repeat;
        min-width: 0;
        height: 44px;
        cursor: pointer;

        &::-webkit-slider-thumb {
            appearance: none;
            border: none;
            border-radius: 50%;
            background-color: var(--color-black);
            width: 28px;
            height: 28px;
        }

        &::-moz-range-thumb {
            border: none;
            border-radius: 50%;
            background-color: var(--color-black);
            width: 28px;
            height: 28px;
        }
    }
}

p {
    color: var(--color-text-soft);
    font-size: var(--text-note);
    text-align: center;
}

.actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
</style>
