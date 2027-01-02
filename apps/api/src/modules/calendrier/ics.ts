import ICAL from 'ical.js'
import type { Evenement, EvenementFields } from './calendrier.type'
import { addDays } from '../budget/period'

const TIME_ZONE = 'Europe/Paris'
// Un événement répété chaque jour depuis plus de 50 ans
const MAX_OCCURRENCES = 20_000

const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: TIME_ZONE,
    dateStyle: 'short',
    timeStyle: 'short',
})

interface Moment {
    date: string
    time: string | null
}

const pad = (value: number) => String(value).padStart(2, '0')

// Date et heure affichées à Paris
function toMoment(time: ICAL.Time): Moment {
    const date = `${time.year}-${pad(time.month)}-${pad(time.day)}`

    if (time.isDate) return { date, time: null }
    // Sans fuseau : la même heure partout
    if (time.zone === ICAL.Timezone.localTimezone) {
        return { date, time: `${pad(time.hour)}:${pad(time.minute)}` }
    }

    const [day, hour] = formatter.format(time.toJSDate()).split(' ')

    return { date: day, time: hour }
}

// Instant d'une heure de Paris, été comme hiver
function toTime({ date, time }: Moment): ICAL.Time {
    if (time === null) return ICAL.Time.fromDateString(date)

    const wanted = Date.parse(`${date}T${time}Z`)
    const getOffset = (instant: number) =>
        Date.parse(`${formatter.format(instant).replace(' ', 'T')}Z`) - instant
    const guess = wanted - getOffset(wanted)

    return ICAL.Time.fromJSDate(new Date(wanted - getOffset(guess)), true)
}

function readAlert(event: ICAL.Component): number | null {
    const trigger = event
        .getFirstSubcomponent('valarm')
        ?.getFirstPropertyValue('trigger')

    return trigger instanceof ICAL.Duration
        ? -Math.round(trigger.toSeconds() / 60) + 0
        : null
}

function toEvenement(
    event: ICAL.Event,
    start: ICAL.Time,
    end: ICAL.Time,
    isRecurring: boolean
): Evenement {
    const first = toMoment(start)
    const last = toMoment(end)

    // iCloud donne le lendemain du dernier jour
    if (first.time === null) {
        last.date = last.date > first.date ? addDays(last.date, -1) : first.date
    }

    return {
        title: event.summary || 'Sans titre',
        start: first.date,
        end: last.date,
        startTime: first.time,
        endTime: last.time,
        place: event.location || null,
        notes: event.description || null,
        alert: readAlert(event.component),
        isRecurring,
    }
}

// Un événement fini à minuit n'occupe pas le jour suivant
const getLastDay = ({ start, end, endTime }: Evenement) =>
    endTime === '00:00' && end > start ? addDays(end, -1) : end

function parse(ics: string): ICAL.Component {
    const calendar = new ICAL.Component(ICAL.parse(ics) as unknown[])

    for (const zone of calendar.getAllSubcomponents('vtimezone')) {
        ICAL.TimezoneService.register(new ICAL.Timezone(zone))
    }

    return calendar
}

const isCancelled = ({ component }: ICAL.Event) =>
    component.getFirstPropertyValue('status') === 'CANCELLED'

function listOccurrences(ics: string, to: string): Evenement[] {
    const events = parse(ics)
        .getAllSubcomponents('vevent')
        .map((component) => new ICAL.Event(component))
    const changed = events.filter((event) => event.isRecurrenceException())
    const list = changed
        .filter((event) => !isCancelled(event))
        .map((event) =>
            toEvenement(event, event.startDate, event.endDate, true)
        )

    for (const event of events) {
        if (event.isRecurrenceException() || isCancelled(event)) continue

        if (!event.isRecurring()) {
            list.push(toEvenement(event, event.startDate, event.endDate, false))
            continue
        }

        const moved = new Set(
            changed.map(({ recurrenceId }) => recurrenceId.toUnixTime())
        )
        const iterator = event.iterator()

        for (let count = 0; count < MAX_OCCURRENCES; count++) {
            const start = iterator.next() as ICAL.Time | undefined

            if (!start || toMoment(start).date > to) break
            if (moved.has(start.toUnixTime())) continue

            const end = start.clone()
            end.addDuration(event.duration)
            list.push(toEvenement(event, start, end, true))
        }
    }

    return list
}

// Ce qui se passe entre deux jours, inclus
export function readEvents(ics: string, from: string, to: string): Evenement[] {
    try {
        return listOccurrences(ics, to)
            .filter((event) => event.start <= to && getLastDay(event) >= from)
            .sort((a, b) => a.start.localeCompare(b.start))
    } catch {
        return []
    }
}

function setDates(event: ICAL.Component, fields: EvenementFields) {
    for (const name of ['dtstart', 'dtend', 'duration']) {
        event.removeAllProperties(name)
    }

    const { start, end, startTime, endTime } = fields
    event.addPropertyWithValue(
        'dtstart',
        toTime({ date: start, time: startTime })
    )
    event.addPropertyWithValue(
        'dtend',
        startTime === null
            ? toTime({ date: addDays(end, 1), time: null })
            : toTime({ date: end, time: endTime })
    )
}

function setText(event: ICAL.Component, name: string, text: string | null) {
    event.removeAllProperties(name)
    if (text) event.addPropertyWithValue(name, text)
}

function setAlert(event: ICAL.Component, alert: number | null) {
    event.removeAllSubcomponents('valarm')
    if (alert === null) return

    const alarm = new ICAL.Component('valarm')
    alarm.addPropertyWithValue('action', 'DISPLAY')
    alarm.addPropertyWithValue('description', 'Rappel')
    alarm.addPropertyWithValue(
        'trigger',
        ICAL.Duration.fromSeconds(-alert * 60)
    )
    event.addSubcomponent(alarm)
}

const stamp = (event: ICAL.Component) =>
    event.updatePropertyWithValue(
        'dtstamp',
        ICAL.Time.fromJSDate(new Date(), true)
    )

export function createIcs(uid: string, fields: EvenementFields): string {
    const calendar = new ICAL.Component('vcalendar')
    calendar.addPropertyWithValue('version', '2.0')
    calendar.addPropertyWithValue('prodid', '-//Meli Melo//FR')

    const event = new ICAL.Component('vevent')
    calendar.addSubcomponent(event)
    event.addPropertyWithValue('uid', uid)
    stamp(event)
    setText(event, 'summary', fields.title)
    setDates(event, fields)
    setText(event, 'location', fields.place)
    setText(event, 'description', fields.notes)
    setAlert(event, fields.alert)

    return calendar.toString()
}

// Ne récrit que ce qui change, pour garder les invités, les fichiers joints…
export function updateIcs(ics: string, fields: EvenementFields): string {
    const calendar = parse(ics)
    const component = calendar.getFirstSubcomponent('vevent')!
    const event = new ICAL.Event(component)
    const old = toEvenement(event, event.startDate, event.endDate, false)
    const hasChanged = (...names: (keyof EvenementFields)[]) =>
        names.some((name) => old[name] !== fields[name])

    if (hasChanged('title')) setText(component, 'summary', fields.title)
    if (hasChanged('notes')) setText(component, 'description', fields.notes)
    if (hasChanged('place')) {
        setText(component, 'location', fields.place)
        // L'ancien lieu sur la carte de l'iPhone
        component.removeAllProperties('x-apple-structured-location')
    }
    if (hasChanged('start', 'end', 'startTime', 'endTime')) {
        setDates(component, fields)
    }
    if (hasChanged('alert')) setAlert(component, fields.alert)

    const sequence = Number(component.getFirstPropertyValue('sequence') ?? 0)
    component.updatePropertyWithValue('sequence', sequence + 1)
    stamp(component)

    return calendar.toString()
}

export const isRecurring = (ics: string): boolean =>
    parse(ics)
        .getAllSubcomponents('vevent')
        .some((component) => {
            const event = new ICAL.Event(component)

            return event.isRecurring() || event.isRecurrenceException()
        })

// Une copie dans un autre calendrier a besoin de son propre identifiant
export function withUid(ics: string, uid: string): string {
    const calendar = parse(ics)
    calendar.getFirstSubcomponent('vevent')!.updatePropertyWithValue('uid', uid)

    return calendar.toString()
}
