import { Bike, Dumbbell, Footprints } from '@lucide/vue'
import type { Component } from 'vue'
import type { ActiviteKind } from '~/utils/fitness.type'

export const activiteIcons: Record<ActiviteKind, Component> = {
    course: Footprints,
    velo: Bike,
    renfo: Dumbbell,
}
