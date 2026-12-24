import { expect, it } from 'vitest'
import { groupByMoment } from './transactions'

const on = (...dates: string[]) => dates.map((date) => ({ date }))

it('range les transactions par moment', () => {
    const items = on(
        '2027-01-20',
        '2027-01-12',
        '2027-01-11',
        '2027-01-10',
        '2026-12-28'
    )

    expect(groupByMoment(items, '2027-01', '2027-01-12')).toEqual([
        { label: 'À venir', items: on('2027-01-20'), showDate: true },
        { label: "Aujourd'hui", items: on('2027-01-12'), showDate: false },
        { label: 'Hier', items: on('2027-01-11'), showDate: false },
        {
            label: 'Plus tôt en janvier',
            items: on('2027-01-10', '2026-12-28'),
            showDate: true,
        },
    ])
})

it('n’affiche que le mois quand il n’y a rien de récent', () => {
    expect(groupByMoment(on('2026-11-05'), '2026-11', '2027-01-12')).toEqual([
        { label: 'En novembre', items: on('2026-11-05'), showDate: true },
    ])
})

it('trouve hier au changement de mois', () => {
    expect(
        groupByMoment(on('2027-02-28'), '2027-03', '2027-03-01')[0]?.label
    ).toBe('Hier')
})
