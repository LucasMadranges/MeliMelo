import { Injectable, NotFoundException } from '@nestjs/common'
import { and, between, desc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { epargnes, transactions } from '../../database/schema'
import type { TransactionDto } from './budget.dto'
import { getPeriod, getPeriodOf, getToday } from './period'
import { PeriodsService } from './periods.service'
import { TypesService } from './types.service'

const columns = {
    id: transactions.id,
    kind: transactions.kind,
    name: transactions.name,
    amount: transactions.amount,
    date: transactions.date,
    typeId: transactions.typeId,
    epargneId: transactions.epargneId,
    recurring: transactions.recurring,
}

const owned = (userId: string, id: number) =>
    and(eq(transactions.userId, userId), eq(transactions.id, id))

@Injectable()
export class TransactionsService {
    constructor(
        private readonly periodsService: PeriodsService,
        private readonly typesService: TypesService
    ) {}

    async list(userId: string, month?: string) {
        await this.periodsService.generateDue(userId)

        const startDay = await this.periodsService.getStartDay(userId)
        const { start, end } = month
            ? getPeriod(month, startDay)
            : getPeriodOf(getToday(), startDay)

        return db
            .select(columns)
            .from(transactions)
            .where(
                and(
                    eq(transactions.userId, userId),
                    between(transactions.date, start, end)
                )
            )
            .orderBy(desc(transactions.date), desc(transactions.id))
    }

    async create(userId: string, transaction: TransactionDto) {
        const values = await this.getValues(userId, transaction)
        const [created] = await db
            .insert(transactions)
            .values({ ...values, userId })
            .returning(columns)

        return created
    }

    async update(userId: string, id: number, transaction: TransactionDto) {
        const values = await this.getValues(userId, transaction)
        const [updated] = await db
            .update(transactions)
            .set(values)
            .where(owned(userId, id))
            .returning(columns)

        if (!updated) throw new NotFoundException('Transaction introuvable')

        return updated
    }

    async remove(userId: string, id: number): Promise<void> {
        const deleted = await db
            .delete(transactions)
            .where(owned(userId, id))
            .returning({ id: transactions.id })

        if (!deleted.length) {
            throw new NotFoundException('Transaction introuvable')
        }
    }

    // Garde le type pour une dépense, l'épargne pour un versement
    private async getValues(userId: string, transaction: TransactionDto) {
        const { kind } = transaction
        const typeId = kind === 'depense' ? transaction.typeId : null
        const epargneId = kind === 'epargne' ? transaction.epargneId : null

        if (typeId !== null) await this.typesService.assertOwned(userId, typeId)
        if (epargneId !== null) await this.assertEpargneOwned(userId, epargneId)

        return { ...transaction, typeId, epargneId }
    }

    private async assertEpargneOwned(
        userId: string,
        id: number
    ): Promise<void> {
        const count = await db.$count(
            epargnes,
            and(eq(epargnes.userId, userId), eq(epargnes.id, id))
        )

        if (!count) throw new NotFoundException('Épargne introuvable')
    }
}
