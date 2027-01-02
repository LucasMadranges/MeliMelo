import '../src/env'

if (!process.env.TEST_DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL est vide, les tests sont annulés')
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
process.env.S3_BUCKET = 'melimelo-test'
process.env.BETTER_AUTH_URL = 'http://localhost:3000'
process.env.TRUSTED_ORIGINS = 'http://192.168.1.10:3000'
process.env.ICLOUD_ENCRYPTION_KEY = Buffer.alloc(32, 'tests').toString('base64')
