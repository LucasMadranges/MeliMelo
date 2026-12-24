import { Bug, HeartPlus, Pill, Syringe } from '@lucide/vue'
import type { Component } from 'vue'
import type { SoinKind } from '~/utils/animaux.type'

export const soinKinds: Record<SoinKind, { label: string; icon: Component }> = {
    vaccin: { label: 'Vaccin', icon: Syringe },
    vermifuge: { label: 'Vermifuge', icon: Pill },
    antipuces: { label: 'Antipuces', icon: Bug },
    autre: { label: 'Autre', icon: HeartPlus },
}

export const repeatOptions = [
    { value: null, label: 'Une seule fois' },
    { value: 1, label: 'Chaque mois' },
    { value: 3, label: 'Tous les 3 mois' },
    { value: 6, label: 'Tous les 6 mois' },
    { value: 12, label: 'Chaque année' },
]
