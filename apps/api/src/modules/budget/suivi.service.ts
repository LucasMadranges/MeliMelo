import { BadRequestException, Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { chargesFixes, epargnes, revenus } from '../../database/schema'
import type { TransactionKind } from './budget.dto'
import { calculate } from './calculs'
import { EpargnesService } from './epargnes.service'
import { getOccurrence, getPeriod, getPeriodOf, getToday } from './period'
import { PeriodsService } from './periods.service'
import { PochettesService } from './pochettes.service'
import { TransactionsService } from './transactions.service'
import { TypesService } from './types.service'

@Injectable()
export class SuiviService {
    constructor(
        private readonly epargnesService: EpargnesService,
        private readonly periodsService: PeriodsService,
        private readonly pochettesService: PochettesService,
        private readonly transactionsService: TransactionsService,
        private readonly typesService: TypesService
    ) {}

    async get(userId: string, month?: string, chosenDate?: string) {
        const today = getToday()
        const startDay = await this.periodsService.getStartDay(userId)
        const period = month
            ? getPeriod(month, startDay)
            : getPeriodOf(today, startDay)
        const date = chosenDate ?? clamp(today, period.start, period.end)

        if (date < period.start || date > period.end) {
            throw new BadRequestException("La date n'est pas dans ce mois")
        }

        // Crée aussi les transactions dues, à faire avant le reste
        const transactions = await this.transactionsService.list(
            userId,
            period.month
        )
        const [planned, pochettes, types, epargnes] = await Promise.all([
            this.getPlanned(userId, period.month, startDay),
            this.pochettesService.list(userId),
            this.typesService.list(userId),
            this.epargnesService.list(userId),
        ])
        const result = calculate({
            period,
            today,
            date,
            transactions,
            planned,
            pochettes,
        })
        const typesById = new Map(types.map((type) => [type.id, type]))

        return {
            period,
            date,
            restantDate: result.restantDate,
            restantPrevu: result.restantPrevu,
            pochettes: pochettes.map(({ id, name, amount, typeId }, index) => ({
                id,
                name,
                color: typesById.get(typeId)!.color,
                amount,
                spent: result.pochettes[index].spent,
                remaining: result.pochettes[index].remaining,
            })),
            types: result.types.map(({ id, total }) => ({
                ...typesById.get(id)!,
                total,
            })),
            epargnes: epargnes.map(({ id, name, goal, saved }) => ({
                id,
                name,
                goal,
                saved,
            })),
        }
    }

    private async getPlanned(userId: string, month: string, startDay: number) {
        const tables: [
            TransactionKind,
            typeof revenus | typeof chargesFixes | typeof epargnes,
        ][] = [
            ['revenu', revenus],
            ['depense', chargesFixes],
            ['epargne', epargnes],
        ]
        const planned = await Promise.all(
            tables.map(async ([kind, table]) => {
                const items = await db
                    .select()
                    .from(table)
                    .where(eq(table.userId, userId))

                return items
                    .filter(({ generatedPeriod }) => generatedPeriod < month)
                    .flatMap((item) => {
                        const date = getOccurrence(item, month, startDay)

                        return date ? [{ kind, amount: item.amount, date }] : []
                    })
            })
        )

        return planned.flat()
    }
}

function clamp(date: string, start: string, end: string): string {
    if (date < start) return start

    return date > end ? end : date
}
