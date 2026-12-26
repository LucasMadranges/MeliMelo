import { describe, expect, it } from 'vitest'
import { drawings } from './drawings'
import { getFigure } from './figure'

describe('getFigure', () => {
    it('propose vingt dessins', () => {
        expect(Object.keys(drawings)).toHaveLength(20)
    })

    it.each(Object.keys(drawings))('dessine %s à chaque instant', (name) => {
        for (const time of [0, 0.25, 0.5, 0.75, 1]) {
            const { behind, front, head } = getFigure(name, time)
            const numbers = [...behind, ...front]
                .flatMap(({ path }) => path.match(/-?[\d.]+/g) ?? [])
                .map(Number)

            expect(numbers.length).toBeGreaterThan(100)
            expect(numbers.every(Number.isFinite)).toBe(true)
            expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0)
            expect(Math.max(...numbers)).toBeLessThanOrEqual(200)
            expect(head.y).toBeGreaterThan(14)
        }
    })

    it('garde les pieds au sol pendant un squat', () => {
        const [standing, squatting] = drawings.squats!.poses

        expect(squatting.ankle[1]).toBe(standing.ankle[1])
    })

    it('ne passe jamais sous le sol pendant des pompes', () => {
        const { front } = getFigure('pompes', 0.5)
        const heights = front.flatMap(({ path }) =>
            [...path.matchAll(/[ML ]?-?[\d.]+ (-?[\d.]+)(?=[LA]|Z)/g)].map(
                (match) => Number(match[1])
            )
        )

        expect(Math.max(...heights)).toBeLessThan(151)
    })

    it('remplace un dessin inconnu par les squats', () => {
        expect(getFigure('inconnu', 1)).toEqual(getFigure('squats', 1))
    })
})
