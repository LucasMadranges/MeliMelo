import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'

const envFile = resolve(process.cwd(), '../../.env')

if (existsSync(envFile)) {
    process.env = {
        ...parseEnv(readFileSync(envFile, 'utf-8')),
        ...process.env,
    }
}
