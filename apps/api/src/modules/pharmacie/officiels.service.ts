import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common'
import { eq, max } from 'drizzle-orm'
import { db } from '../../database/database'
import { medicamentsOfficiels } from '../../database/schema'
import { decode, parseOfficiels } from './officiel'

const URL = 'https://base-donnees-publique.medicaments.gouv.fr/download/file'
const TIMEOUT = 30_000
const MAX_AGE = 30 * 24 * 60 * 60 * 1000
// PostgreSQL limite le nombre de valeurs par requête
const CHUNK = 5000

// Tous les noms sont copiés ici : le site ne sait pas ce qui est scanné
@Injectable()
export class OfficielsService {
    private readonly logger = new Logger(OfficielsService.name)
    private importing?: Promise<void>

    async find(code: string) {
        await this.refresh()

        const [found] = await db
            .select({
                name: medicamentsOfficiels.name,
                quantity: medicamentsOfficiels.quantity,
                unit: medicamentsOfficiels.unit,
            })
            .from(medicamentsOfficiels)
            .where(eq(medicamentsOfficiels.code, code))

        return found
    }

    // Attendu seulement la première fois, puis une fois par mois sans attendre
    private async refresh(): Promise<void> {
        const [{ importedAt }] = await db
            .select({ importedAt: max(medicamentsOfficiels.importedAt) })
            .from(medicamentsOfficiels)

        if (importedAt && Date.now() - importedAt.getTime() < MAX_AGE) return

        this.importing ??= this.import().finally(() => {
            this.importing = undefined
        })

        const done = this.importing.catch((error) => {
            this.logger.error(error)

            if (!importedAt) {
                throw new ServiceUnavailableException(
                    'La base des médicaments ne répond pas, écris le nom'
                )
            }
        })

        if (!importedAt) await done
    }

    private async import(): Promise<void> {
        const [noms, boites] = await Promise.all([
            this.download('CIS_bdpm.txt'),
            this.download('CIS_CIP_bdpm.txt'),
        ])
        const officiels = parseOfficiels(noms, boites)

        // Une page d'erreur ne doit pas effacer les noms connus
        if (!officiels.length) throw new Error('Base des médicaments illisible')

        const importedAt = new Date()

        await db.transaction(async (transaction) => {
            await transaction.delete(medicamentsOfficiels)

            for (let start = 0; start < officiels.length; start += CHUNK) {
                await transaction
                    .insert(medicamentsOfficiels)
                    .values(
                        officiels
                            .slice(start, start + CHUNK)
                            .map((officiel) => ({ ...officiel, importedAt }))
                    )
                    .onConflictDoNothing()
            }
        })
    }

    private async download(file: string): Promise<string> {
        const response = await fetch(`${URL}/${file}`, {
            signal: AbortSignal.timeout(TIMEOUT),
        })

        if (!response.ok) throw new Error(`${file} : ${response.status}`)

        return decode(new Uint8Array(await response.arrayBuffer()))
    }
}
