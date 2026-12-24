import { sql } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { db } from './database'

describe('database', () => {
    afterAll(() => db.$client.end())

    it('se connecte à la base de test', async () => {
        const result = await db.execute(sql`select current_database() as name`)

        expect(result.rows[0].name).toBe('melimelo_test')
    })
})
