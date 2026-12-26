import { describe, expect, it } from 'vitest'
import type { Programme } from './fitness.type'
import {
    getElapsed,
    getSortieElapsed,
    getSteps,
    goNext,
    startSeance,
    syncSeance,
} from './seance'

const programme = {
    id: 1,
    name: 'Matin',
    rounds: 2,
    exercices: [
        { name: 'Squats', unit: 'repetitions', quantity: 10, met: 50 },
        { name: 'Gainage', unit: 'secondes', quantity: 30, met: 40 },
    ],
} as Programme

const steps = getSteps(programme)
const REST = 20
const at = (seconds: number) => seconds * 1000

describe('séance', () => {
    it('répète les exercices à chaque tour', () => {
        expect(
            steps.map(({ name, position, round }) => [name, position, round])
        ).toEqual([
            ['Squats', 1, 1],
            ['Gainage', 2, 1],
            ['Squats', 1, 2],
            ['Gainage', 2, 2],
        ])
    })

    it('attend « Suivant » pour des répétitions', () => {
        const seance = syncSeance(startSeance(0), steps, REST, at(500))

        expect(seance).toMatchObject({ index: 0, phase: 'exercice' })
    })

    it('passe au repos, puis à l’exercice suivant tout seul', () => {
        const rest = goNext(startSeance(0), steps, at(40))

        expect(rest).toMatchObject({ index: 0, phase: 'repos' })
        expect(syncSeance(rest, steps, REST, at(59))).toBe(rest)
        expect(syncSeance(rest, steps, REST, at(60))).toMatchObject({
            index: 1,
            phase: 'exercice',
            phaseStartedAt: at(60),
        })
    })

    it('rattrape le temps passé écran éteint', () => {
        const rest = goNext(startSeance(0), steps, at(40))
        const seance = syncSeance(rest, steps, REST, at(300))

        // Repos, 30 s de gainage, repos, puis les squats attendent
        expect(seance).toMatchObject({
            index: 2,
            phase: 'exercice',
            phaseStartedAt: at(110),
        })
    })

    it('finit au dernier exercice et arrête le temps', () => {
        let seance = goNext(startSeance(0), steps, at(40))
        seance = syncSeance(seance, steps, REST, at(200))
        seance = goNext(seance, steps, at(200))
        seance = syncSeance(seance, steps, REST, at(1000))

        expect(seance).toMatchObject({ index: 3, phase: 'fin' })
        expect(getElapsed(seance, at(1000))).toBe(250)
    })

    it('additionne l’effort, moins fort pendant le repos', () => {
        const rest = goNext(startSeance(0), steps, at(40))

        expect(rest.effort).toBe(40 * 50)
        expect(goNext(rest, steps, at(50)).effort).toBe(40 * 50 + 10 * 20)
    })
})

describe('sortie', () => {
    it('ne compte pas les pauses', () => {
        const sortie = { startedAt: 0, paused: at(10), pausedAt: null }

        expect(getSortieElapsed(sortie, at(100))).toBe(90)
        expect(getSortieElapsed({ ...sortie, pausedAt: at(50) }, at(100))).toBe(
            40
        )
    })
})
