import '../src/env'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'

export default async () => {
    if (!process.env.TEST_DATABASE_URL) {
        throw new Error('TEST_DATABASE_URL est vide, les tests sont annulés')
    }

    const db = drizzle(process.env.TEST_DATABASE_URL)

    await migrate(db, { migrationsFolder: './drizzle' })
    await db.$client.end()
}
