import '../src/env'

if (!process.env.TEST_DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL est vide, les tests sont annulés')
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
