import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { IcloudClient } from './icloud.client'

const login = { appleId: 'a@icloud.test', password: 'secret' }

describe('IcloudClient', () => {
    const client = new IcloudClient()
    let server: Server
    let url: string
    let status: number

    beforeAll(async () => {
        server = createServer((_request, response) => {
            response.writeHead(status).end()
        })
        await new Promise<void>((done) => {
            server.listen(0, '127.0.0.1', done)
        })
        url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`
    })

    afterAll(() => server.close())

    const list = () =>
        client.listEvents(
            login,
            url,
            '2027-01-01T00:00:00.000Z',
            '2027-02-01T00:00:00.000Z'
        )

    it.each([
        [401, 'refuse'],
        [500, 'indisponible'],
        [503, 'indisponible'],
    ])('signale une réponse %i à la lecture', async (code, reason) => {
        status = code

        await expect(list()).rejects.toMatchObject({ reason })
    })

    it.each([
        [403, 'interdit'],
        [412, 'conflit'],
        [404, 'conflit'],
        [503, 'indisponible'],
    ])("signale une réponse %i à l'écriture", async (code, reason) => {
        status = code

        await expect(
            client.update(login, `${url}1.ics`, '"1"', '')
        ).rejects.toMatchObject({ reason })
    })

    it('signale un serveur injoignable', async () => {
        await expect(
            client.remove(login, 'http://127.0.0.1:1/1.ics', '"1"')
        ).rejects.toMatchObject({ reason: 'indisponible' })
    })
})
