import { REST_MET } from './fitness'
import type { Programme, ProgrammeExercice } from './fitness.type'

export interface Step extends ProgrammeExercice {
    position: number
    round: number
}

// Tout part de l'heure de début, donc le temps reste juste écran éteint
export interface Seance {
    startedAt: number
    index: number
    phase: 'exercice' | 'repos' | 'fin'
    phaseStartedAt: number
    // Secondes multipliées par l'intensité, pour les calories
    effort: number
}

export interface Sortie {
    startedAt: number
    paused: number
    pausedAt: number | null
}

export const getSteps = ({ rounds, exercices }: Programme): Step[] =>
    Array.from({ length: rounds }, (_, round) =>
        exercices.map((exercice, index) => ({
            ...exercice,
            position: index + 1,
            round: round + 1,
        }))
    ).flat()

export const startSeance = (now: number): Seance => ({
    startedAt: now,
    index: 0,
    phase: 'exercice',
    phaseStartedAt: now,
    effort: 0,
})

export const getPhaseElapsed = (seance: Seance, now: number) =>
    Math.max(0, (now - seance.phaseStartedAt) / 1000)

export const getElapsed = (
    { phase, startedAt, phaseStartedAt }: Seance,
    now: number
) => Math.max(0, ((phase === 'fin' ? phaseStartedAt : now) - startedAt) / 1000)

export function getEffort(seance: Seance, steps: Step[], now: number): number {
    if (seance.phase === 'fin') return seance.effort

    const met = seance.phase === 'repos' ? REST_MET : steps[seance.index]!.met

    return seance.effort + getPhaseElapsed(seance, now) * met
}

export function goNext(seance: Seance, steps: Step[], now: number): Seance {
    if (seance.phase === 'fin') return seance

    const isRest = seance.phase === 'repos'
    const isLast = seance.index === steps.length - 1

    return {
        ...seance,
        index: isRest ? seance.index + 1 : seance.index,
        phase: isRest ? 'exercice' : isLast ? 'fin' : 'repos',
        phaseStartedAt: now,
        effort: getEffort(seance, steps, now),
    }
}

// Fin du repos ou d'un exercice minuté : on passe à la suite tout seul
export function syncSeance(
    seance: Seance,
    steps: Step[],
    rest: number,
    now: number
): Seance {
    let current = seance

    while (current.phase !== 'fin') {
        const step = steps[current.index]!
        const limit =
            current.phase === 'repos'
                ? rest
                : step.unit === 'secondes'
                  ? step.quantity
                  : Infinity

        if (getPhaseElapsed(current, now) < limit) break

        current = goNext(current, steps, current.phaseStartedAt + limit * 1000)
    }

    return current
}

export const getSortieElapsed = (
    { startedAt, paused, pausedAt }: Sortie,
    now: number
) => Math.max(0, ((pausedAt ?? now) - startedAt - paused) / 1000)
