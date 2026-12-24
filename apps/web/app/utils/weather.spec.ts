import { CloudRain, CloudSun, Moon, Sun } from '@lucide/vue'
import { expect, it } from 'vitest'
import { formatAge, getDayLabel, getSky } from './weather'

it.each([
    [0, 'ciel dégagé'],
    [2, 'éclaircies'],
    [3, 'couvert'],
    [45, 'brouillard'],
    [53, 'bruine'],
    [63, 'pluie'],
    [67, 'pluie verglaçante'],
    [75, 'neige'],
    [81, 'averses'],
    [86, 'averses de neige'],
    [95, 'orage'],
    [99, 'orage'],
])('traduit le code %i en « %s »', (code, label) => {
    expect(getSky(code, true).label).toBe(label)
})

it('remplace le soleil par la lune la nuit', () => {
    expect(getSky(0, true).icon).toBe(Sun)
    expect(getSky(0, false).icon).toBe(Moon)
    expect(getSky(2, true).icon).toBe(CloudSun)
    expect(getSky(63, false).icon).toBe(CloudRain)
})

it('nomme les jours par rapport à aujourd’hui', () => {
    const today = '2027-01-01'

    expect(getDayLabel('2026-12-31', today)).toBe('Hier')
    expect(getDayLabel('2027-01-01', today)).toBe('Auj.')
    expect(getDayLabel('2027-01-02', today)).toBe('Sam.')
    expect(getDayLabel('2027-01-06', today)).toBe('Mer.')
})

it.each([
    [-5_000, "à l'instant"],
    [59_000, "à l'instant"],
    [60_000, 'il y a 1 min'],
    [14.9 * 60_000, 'il y a 14 min'],
    [60 * 60_000, 'il y a 1 h'],
    [150 * 60_000, 'il y a 2 h'],
])('écrit une ancienneté de %i ms : « %s »', (age, label) => {
    expect(formatAge(age)).toBe(label)
})
