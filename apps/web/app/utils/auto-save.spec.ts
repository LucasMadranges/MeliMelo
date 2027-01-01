import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAutoSave, type SaveStatus } from './auto-save'

describe('createAutoSave', () => {
    let statuses: SaveStatus[]
    const send = vi.fn<(draft: string) => Promise<void>>()

    const create = () =>
        createAutoSave<string>({
            send,
            onStatus: (status) => statuses.push(status),
        })

    beforeEach(() => {
        vi.useFakeTimers()
        statuses = []
        send.mockReset().mockResolvedValue()
    })

    afterEach(() => vi.useRealTimers())

    it('attend une pause, puis envoie seulement le dernier texte', async () => {
        const save = create()
        save.change('a')
        await vi.advanceTimersByTimeAsync(500)
        save.change('ab')
        await vi.advanceTimersByTimeAsync(500)
        expect(send).not.toHaveBeenCalled()

        await vi.advanceTimersByTimeAsync(500)
        expect(send.mock.calls).toEqual([['ab']])
        expect(statuses.at(-1)).toBe('saved')
        expect(save.isDirty()).toBe(false)
    })

    it('enregistre quand même si on écrit sans pause', async () => {
        const save = create()

        for (let i = 0; i < 20; i++) {
            save.change(String(i))
            await vi.advanceTimersByTimeAsync(500)
        }

        expect(send).toHaveBeenCalled()
    })

    it('envoie à la suite ce qui est écrit pendant un envoi', async () => {
        let finish = () => {}
        send.mockImplementationOnce(
            () => new Promise((resolve) => (finish = resolve))
        )
        const save = create()
        save.change('a')
        const flushed = save.flush()
        save.change('ab')
        await vi.advanceTimersByTimeAsync(5000)
        expect(send).toHaveBeenCalledTimes(1)

        finish()
        await flushed
        expect(send.mock.calls).toEqual([['a'], ['ab']])
        expect(save.isDirty()).toBe(false)
    })

    it('garde le texte sans réseau et réessaie', async () => {
        send.mockRejectedValueOnce(new Error('réseau'))
        const save = create()
        save.change('a')
        await save.flush()
        expect(statuses.at(-1)).toBe('offline')
        expect(save.isDirty()).toBe(true)

        await vi.advanceTimersByTimeAsync(5000)
        expect(send).toHaveBeenCalledTimes(2)
        expect(statuses.at(-1)).toBe('saved')
    })

    it.each([
        [409, 'conflict'],
        [404, 'removed'],
        [413, 'refused'],
        [400, 'refused'],
    ])('ne réessaie pas après une erreur %i', async (status, expected) => {
        send.mockRejectedValue({ statusCode: status })
        const save = create()
        save.change('a')
        await save.flush()
        await vi.advanceTimersByTimeAsync(60_000)

        expect(send).toHaveBeenCalledTimes(1)
        expect(statuses.at(-1)).toBe(expected)
        expect(save.isDirty()).toBe(true)
    })

    it("n'envoie plus rien une fois arrêté", async () => {
        const save = create()
        save.change('a')
        save.stop()
        await vi.advanceTimersByTimeAsync(5000)

        expect(send).not.toHaveBeenCalled()
        expect(save.isDirty()).toBe(false)
    })
})
