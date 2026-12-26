import { drawings, type Point, type Pose } from './drawings'

interface Shape {
    path: string
    color: string
}

// Un membre : deux cercles reliés, rayon compris
type Limb = [Point, number, Point, number, string]

const LINE = 2.2
const SKIN = '#f3d3ae'
const SHIRT = '#da983d'
const SHORTS = '#1f5c57'
const SHOES = '#fbf6ed'
export const INK = '#1f1a14'
export { SKIN }

const mix = (a: number, b: number, time: number) => a + (b - a) * time

const between = (a: Point, b: Point, time: number): Point => [
    mix(a[0], b[0], time),
    mix(a[1], b[1], time),
]

const getAngle = (from: Point, to: Point) =>
    Math.atan2(to[1] - from[1], to[0] - from[0])

// Fait tourner un membre autour de son articulation, sans le raccourcir
function swing(
    [startFrom, startTo]: [Point, Point],
    [endFrom, endTo]: [Point, Point],
    origin: Point,
    time: number
): Point {
    const start = getAngle(startFrom, startTo)
    const turn = getAngle(endFrom, endTo) - start
    const shortTurn = Math.atan2(Math.sin(turn), Math.cos(turn))
    const angle = start + shortTurn * time
    const length = mix(
        Math.hypot(startTo[0] - startFrom[0], startTo[1] - startFrom[1]),
        Math.hypot(endTo[0] - endFrom[0], endTo[1] - endFrom[1]),
        time
    )

    return [
        origin[0] + length * Math.cos(angle),
        origin[1] + length * Math.sin(angle),
    ]
}

function getPose([a, b]: [Pose, Pose], time: number, swingLegs = false): Pose {
    const slide = (name: keyof Pose) => between(a[name]!, b[name]!, time)
    const turn = (from: keyof Pose, to: keyof Pose, origin: Point) =>
        swing([a[from]!, a[to]!], [b[from]!, b[to]!], origin, time)

    const shoulder = slide('shoulder')
    const hip = slide('hip')
    const elbow = turn('shoulder', 'elbow', shoulder)
    const isPlanted =
        Math.hypot(b.hand[0] - a.hand[0], b.hand[1] - a.hand[1]) < 8
    const pose: Pose = {
        head: slide('head'),
        shoulder,
        elbow,
        // Une main posée au sol ne bouge pas
        hand: isPlanted ? slide('hand') : turn('elbow', 'hand', elbow),
        hip,
        knee: slide('knee'),
        ankle: slide('ankle'),
        toe: slide('toe'),
    }

    if (swingLegs) {
        pose.knee = turn('hip', 'knee', hip)
        pose.ankle = turn('knee', 'ankle', pose.knee)
        pose.toe = turn('ankle', 'toe', pose.ankle)
    }

    if (a.farElbow) {
        pose.farElbow = turn('shoulder', 'farElbow', shoulder)
        pose.farHand = turn('farElbow', 'farHand', pose.farElbow)
    }

    if (a.farKnee) {
        pose.farKnee = swingLegs
            ? turn('hip', 'farKnee', hip)
            : slide('farKnee')
        pose.farAnkle = swingLegs
            ? turn('farKnee', 'farAnkle', pose.farKnee)
            : slide('farAnkle')
        pose.farToe = swingLegs
            ? turn('farAnkle', 'farToe', pose.farAnkle)
            : slide('farToe')
    }

    return pose
}

function getPath([a, radiusA, b, radiusB]: Limb, extra = 0): string {
    const [start, end] = [radiusA + extra, radiusB + extra]
    const distance = Math.max(0.1, Math.hypot(b[0] - a[0], b[1] - a[1]))
    const angle = getAngle(a, b)
    const side = Math.acos(Math.min(1, Math.max(-1, (start - end) / distance)))
    const point = ([x, y]: Point, radius: number, direction: number) =>
        [
            (x + radius * Math.cos(direction)).toFixed(1),
            (y + radius * Math.sin(direction)).toFixed(1),
        ].join(' ')

    return [
        `M${point(a, start, angle + side)}`,
        `L${point(b, end, angle + side)}`,
        `A${end} ${end} 0 0 0 ${point(b, end, angle - side)}`,
        `L${point(a, start, angle - side)}`,
        `A${start} ${start} 0 1 0 ${point(a, start, angle + side)}Z`,
    ].join('')
}

// Le contour est la même forme, plus grande, dessinée derrière
const outline = (limbs: Limb[]): Shape[] => [
    ...limbs.map((limb) => ({ path: getPath(limb, LINE), color: INK })),
    ...limbs.map((limb) => ({ path: getPath(limb), color: limb[4] })),
]

const getLeg = (hip: Point, knee: Point, ankle: Point, toe: Point) => [
    ...outline([
        [knee, 6.5, ankle, 3.8, SKIN],
        [between(knee, ankle, 0.12), 6.2, between(knee, ankle, 0.55), 5, SKIN],
        [ankle, 3.8, toe, 2.8, SHOES],
    ]),
    ...outline([[hip, 10, knee, 6.5, SHORTS]]),
]

const getArm = (shoulder: Point, elbow: Point, hand: Point) => [
    ...outline([[elbow, 4.6, hand, 3.2, SKIN]]),
    ...outline([[shoulder, 6.3, elbow, 4.5, SHIRT]]),
]

function getSide(pose: Pose) {
    const { head, shoulder, elbow, hand, hip, knee, ankle, toe } = pose
    const waist = between(shoulder, hip, 0.55)

    return {
        behind: [
            ...(pose.farElbow
                ? getArm(shoulder, pose.farElbow, pose.farHand!)
                : []),
            ...(pose.farKnee
                ? getLeg(hip, pose.farKnee, pose.farAnkle!, pose.farToe!)
                : []),
            ...getLeg(hip, knee, ankle, toe),
            ...outline([[shoulder, 5.5, head, 4.5, SKIN]]),
            ...outline([
                [waist, 8, hip, 10, SHORTS],
                [hip, 10, knee, 6.5, SHORTS],
            ]),
            ...outline([
                [shoulder, 10.5, between(shoulder, hip, 0.62), 8, SHIRT],
            ]),
        ],
        head: {
            x: head[0],
            y: head[1],
            angle: ((getAngle(shoulder, head) * 180) / Math.PI + 90) * 0.75,
        },
        front: getArm(shoulder, elbow, hand),
    }
}

function getFront({ head, ...pose }: Pose) {
    const mirror = ([x, y]: Point): Point => [200 - x, y]
    const sides = [(point: Point) => point, mirror]
    const { shoulder, elbow, hand, hip, knee, ankle, toe } = pose
    const waist: Point = [100, hip[1] - 10]

    return {
        behind: [
            ...sides.flatMap((side) =>
                getLeg(side(hip), side(knee), side(ankle), side(toe))
            ),
            ...outline([[[100, shoulder[1]], 5.5, head, 4.5, SKIN]]),
            ...sides.flatMap((side) =>
                getArm(side(shoulder), side(elbow), side(hand))
            ),
            ...outline([[waist, 10, [100, hip[1]], 11, SHORTS]]),
            ...sides.map((side) => ({
                path: getPath([side(hip), 10, side(knee), 6.5, SHORTS]),
                color: SHORTS,
            })),
            ...outline([
                [mirror(shoulder), 6.3, shoulder, 6.3, SHIRT],
                [[100, shoulder[1] + 6], 12, waist, 9.5, SHIRT],
            ]),
        ],
        head: { x: head[0], y: head[1], angle: 0 },
        front: [],
    }
}

// time va de 0 (première position) à 1 (deuxième position)
export function getFigure(name: string, time: number) {
    const drawing = drawings[name] ?? drawings.squats!
    const pose = getPose(drawing.poses, time, drawing.swing)

    return {
        ...(drawing.front ? getFront(pose) : getSide(pose)),
        isFront: Boolean(drawing.front),
        hasWall: Boolean(drawing.wall),
    }
}
