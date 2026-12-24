import {
    Cloud,
    CloudDrizzle,
    CloudFog,
    CloudLightning,
    CloudMoon,
    CloudRain,
    CloudSnow,
    CloudSun,
    Moon,
    Sun,
} from '@lucide/vue'
import type { Component } from 'vue'

interface Sky {
    label: string
    icon: Component
}

// Codes météo de l'OMM, regroupés : chaque ligne vaut jusqu'au code indiqué
const skies: (Sky & { upTo: number; nightIcon?: Component })[] = [
    { upTo: 0, label: 'ciel dégagé', icon: Sun, nightIcon: Moon },
    { upTo: 2, label: 'éclaircies', icon: CloudSun, nightIcon: CloudMoon },
    { upTo: 3, label: 'couvert', icon: Cloud },
    { upTo: 48, label: 'brouillard', icon: CloudFog },
    { upTo: 55, label: 'bruine', icon: CloudDrizzle },
    { upTo: 57, label: 'bruine verglaçante', icon: CloudDrizzle },
    { upTo: 65, label: 'pluie', icon: CloudRain },
    { upTo: 67, label: 'pluie verglaçante', icon: CloudRain },
    { upTo: 77, label: 'neige', icon: CloudSnow },
    { upTo: 82, label: 'averses', icon: CloudRain },
    { upTo: 86, label: 'averses de neige', icon: CloudSnow },
    { upTo: 99, label: 'orage', icon: CloudLightning },
]

export function getSky(code: number, isDay: boolean): Sky {
    const { label, icon, nightIcon } =
        skies.find(({ upTo }) => code <= upTo) ?? skies.at(-1)!

    return { label, icon: isDay ? icon : (nightIcon ?? icon) }
}
