import { describe, expect, it } from 'vitest'
import type { EvenementFields } from './calendrier.type'
import { createIcs, readEvents, updateIcs } from './ics'

const paris = `BEGIN:VTIMEZONE
TZID:Europe/Paris
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
TZNAME:CEST
DTSTART:19810329T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
TZNAME:CET
DTSTART:19961027T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE`

const wrap = (...events: string[]) =>
    [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        paris,
        ...events.map((event) => `BEGIN:VEVENT\n${event}\nEND:VEVENT`),
        'END:VCALENDAR',
    ]
        .join('\n')
        .replace(/\n/g, '\r\n')

const dentist = wrap(`UID:1
DTSTAMP:20270101T100000Z
SEQUENCE:2
SUMMARY:Dentiste
DTSTART;TZID=Europe/Paris:20270112T093000
DTEND;TZID=Europe/Paris:20270112T101500
LOCATION:Place du Marché
DESCRIPTION:Carte Vitale
ATTENDEE;CN=Alex:mailto:alex@exemple.fr
ATTACH:https://exemple.fr/plan.pdf
URL:https://exemple.fr
BEGIN:VALARM
ACTION:DISPLAY
DESCRIPTION:Rappel
TRIGGER:-PT1H
END:VALARM`)

const fields: EvenementFields = {
    title: 'Dentiste',
    start: '2027-01-12',
    end: '2027-01-12',
    startTime: '09:30',
    endTime: '10:15',
    place: 'Place du Marché',
    notes: 'Carte Vitale',
    alert: 60,
}

const read = (ics: string, from = '2027-01-01', to = '2027-01-31') =>
    readEvents(ics, from, to)
const dates = (ics: string, from?: string, to?: string) =>
    read(ics, from, to).map(({ start, startTime }) => [start, startTime])

describe('readEvents', () => {
    it('lit un événement à heure fixe', () => {
        expect(read(dentist)).toEqual([{ ...fields, isRecurring: false }])
        expect(read(dentist, '2027-01-13')).toEqual([])
    })

    it("convertit une heure d'un autre fuseau", () => {
        const utc = wrap('UID:1\nDTSTART:20270112T233000Z\nDURATION:PT1H')

        expect(read(utc)).toMatchObject([
            {
                title: 'Sans titre',
                start: '2027-01-13',
                startTime: '00:30',
                endTime: '01:30',
                place: null,
                alert: null,
            },
        ])
    })

    it('garde les heures sans fuseau telles quelles', () => {
        const floating = wrap(
            'UID:1\nDTSTART:20270112T080000\nDTEND:20270112T090000'
        )

        expect(read(floating)).toMatchObject([
            { startTime: '08:00', endTime: '09:00' },
        ])
    })

    it('compte le dernier jour des événements de la journée', () => {
        const day = (end: string) =>
            wrap(`UID:1\nDTSTART;VALUE=DATE:20270110${end}`)

        expect(read(day(''))).toMatchObject([
            { start: '2027-01-10', end: '2027-01-10', startTime: null },
        ])
        expect(read(day('\nDTEND;VALUE=DATE:20270113'))).toMatchObject([
            { start: '2027-01-10', end: '2027-01-12', endTime: null },
        ])
    })

    it('trouve un événement commencé avant la période', () => {
        const night = wrap(
            'UID:1\nDTSTART;TZID=Europe/Paris:20261231T220000\nDTEND;TZID=Europe/Paris:20270101T010000'
        )
        const midnight = wrap(
            'UID:1\nDTSTART;TZID=Europe/Paris:20261231T220000\nDTEND;TZID=Europe/Paris:20270101T000000'
        )

        expect(read(night)).toMatchObject([
            { start: '2026-12-31', end: '2027-01-01', endTime: '01:00' },
        ])
        // Fini à minuit : rien le 1er
        expect(read(midnight)).toEqual([])
    })

    it("garde l'heure d'un événement répété au changement d'heure", () => {
        const weekly = wrap(
            'UID:1\nDTSTART;TZID=Europe/Paris:20270105T090000\nDTEND;TZID=Europe/Paris:20270105T100000\nRRULE:FREQ=WEEKLY'
        )

        expect(dates(weekly, '2027-03-22', '2027-04-04')).toEqual([
            ['2027-03-23', '09:00'],
            ['2027-03-30', '09:00'],
        ])
        expect(read(weekly)[0].isRecurring).toBe(true)
    })

    it('suit les dates annulées et déplacées', () => {
        const series = wrap(
            `UID:1
SUMMARY:Yoga
DTSTART;TZID=Europe/Paris:20270105T180000
DTEND;TZID=Europe/Paris:20270105T190000
RRULE:FREQ=WEEKLY;COUNT=5
EXDATE;TZID=Europe/Paris:20270112T180000`,
            `UID:1
SUMMARY:Yoga en salle
RECURRENCE-ID;TZID=Europe/Paris:20270202T180000
DTSTART;TZID=Europe/Paris:20270130T100000
DTEND;TZID=Europe/Paris:20270130T110000`,
            `UID:1
STATUS:CANCELLED
RECURRENCE-ID;TZID=Europe/Paris:20270126T180000
DTSTART;TZID=Europe/Paris:20270126T180000`
        )

        expect(dates(series)).toEqual([
            ['2027-01-05', '18:00'],
            ['2027-01-19', '18:00'],
            ['2027-01-30', '10:00'],
        ])
    })

    it('ne bloque pas sur un fichier illisible', () => {
        expect(read('bizarre')).toEqual([])
    })
})

describe('createIcs', () => {
    it.each<Partial<EvenementFields>>([
        {},
        { end: '2027-01-13', startTime: '22:00', endTime: '00:30' },
        { startTime: null, endTime: null, alert: 900, end: '2027-01-14' },
        { startTime: null, endTime: null, alert: -540 },
        { place: null, notes: null, alert: null },
        { title: 'Été ; 1, 2', notes: 'Ligne 1\nLigne 2\nEND:VEVENT' },
        { start: '2027-07-01', end: '2027-07-01', alert: 0 },
    ])('redonne les mêmes champs : %j', (change) => {
        const event = { ...fields, ...change }
        const ics = createIcs('UID-1', event)

        expect(ics).toContain('UID:UID-1')
        expect(readEvents(ics, '2027-01-01', '2027-12-31')).toEqual([
            { ...event, isRecurring: false },
        ])
    })
})

describe('updateIcs', () => {
    const change = (fieldsChanged: Partial<EvenementFields>, ics = dentist) =>
        updateIcs(ics, { ...fields, ...fieldsChanged })

    it("change l'heure et garde ce que l'app n'affiche pas", () => {
        const ics = change({ startTime: '14:00', endTime: '15:00' })

        expect(read(ics)).toMatchObject([
            { startTime: '14:00', endTime: '15:00', alert: 60 },
        ])
        for (const line of ['ATTENDEE', 'ATTACH', 'URL:', 'SEQUENCE:3']) {
            expect(ics).toContain(line)
        }
        expect(ics).not.toMatch(/TZID=[^:]*:\d{8}T\d{6}Z/)
    })

    it('ne touche pas aux dates et alertes inchangées', () => {
        const ics = change({ title: 'Dentiste Julie' })

        expect(ics).toContain('SUMMARY:Dentiste Julie')
        expect(ics).toContain('DTSTART;TZID=Europe/Paris:20270112T093000')
        expect(ics).toContain('DESCRIPTION:Rappel')
    })

    it('passe à toute la journée, change et retire une alerte', () => {
        const day = change({ startTime: null, endTime: null, alert: 900 })

        expect(read(day)).toMatchObject([
            { startTime: null, end: '2027-01-12', alert: 900 },
        ])
        expect(change({ alert: null })).not.toContain('VALARM')
    })

    it('remplace une durée par une fin', () => {
        const ics = change(
            { place: null, notes: null, alert: null },
            wrap('UID:1\nDTSTART:20270112T080000Z\nDURATION:PT1H')
        )

        expect(ics).not.toContain('DURATION')
        expect(read(ics)).toMatchObject([{ endTime: '10:15' }])
    })
})
