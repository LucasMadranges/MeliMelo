import { describe, expect, it } from 'vitest'
import {
    getCropArea,
    getCropSize,
    MAX_ZOOM,
    moveCrop,
    startCrop,
    zoomCrop,
} from './crop'

const landscape = { width: 400, height: 200 }
const portrait = { width: 300, height: 600 }

describe('crop', () => {
    it('part du plus grand carré centré', () => {
        expect(getCropArea(landscape, startCrop)).toEqual({
            x: 100,
            y: 0,
            size: 200,
        })
        expect(getCropArea(portrait, startCrop)).toEqual({
            x: 0,
            y: 150,
            size: 300,
        })
    })

    it('donne la taille affichée par rapport au cercle', () => {
        expect(getCropSize(landscape, 1)).toEqual({ width: 2, height: 1 })
        expect(getCropSize(portrait, 1.5)).toEqual({ width: 1.5, height: 3 })
    })

    it('montre la gauche de la photo quand on la glisse vers la droite', () => {
        const crop = moveCrop(landscape, startCrop, 0.25, 0)

        expect(getCropArea(landscape, crop)).toEqual({ x: 50, y: 0, size: 200 })
    })

    it('ne laisse jamais de vide dans le cercle', () => {
        const farRight = moveCrop(landscape, startCrop, 10, 10)
        const farLeft = moveCrop(landscape, startCrop, -10, -10)

        expect(getCropArea(landscape, farRight)).toEqual({
            x: 0,
            y: 0,
            size: 200,
        })
        expect(getCropArea(landscape, farLeft)).toEqual({
            x: 200,
            y: 0,
            size: 200,
        })
    })

    it('zoome autour du centre du cercle', () => {
        const crop = zoomCrop(landscape, startCrop, 2)

        expect(getCropArea(landscape, crop)).toEqual({
            x: 150,
            y: 50,
            size: 100,
        })
    })

    it('recale la photo quand on dézoome depuis un coin', () => {
        const zoomed = zoomCrop(landscape, startCrop, 2)
        const corner = moveCrop(landscape, zoomed, 10, 10)
        const crop = zoomCrop(landscape, corner, 1)

        expect(getCropArea(landscape, crop)).toEqual({ x: 0, y: 0, size: 200 })
    })

    it('limite le zoom', () => {
        expect(zoomCrop(landscape, startCrop, 0.2).zoom).toBe(1)
        expect(zoomCrop(landscape, startCrop, 50).zoom).toBe(MAX_ZOOM)
    })
})
