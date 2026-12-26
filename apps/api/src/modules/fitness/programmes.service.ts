import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'
import { and, asc, eq, inArray } from 'drizzle-orm'
import { db } from '../../database/database'
import {
    exercices,
    programmeExercices,
    programmes,
} from '../../database/schema'
import { visible } from './exercices.service'
import type { ProgrammeDto, ProgrammeExerciceDto } from './fitness.dto'

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

const columns = {
    id: programmes.id,
    name: programmes.name,
    rounds: programmes.rounds,
}

const owned = (userId: string, id: number) =>
    and(eq(programmes.userId, userId), eq(programmes.id, id))

@Injectable()
export class ProgrammesService {
    async list(userId: string) {
        const [list, items] = await Promise.all([
            db
                .select(columns)
                .from(programmes)
                .where(eq(programmes.userId, userId))
                .orderBy(asc(programmes.id)),
            db
                .select({
                    programmeId: programmeExercices.programmeId,
                    exerciceId: programmeExercices.exerciceId,
                    unit: programmeExercices.unit,
                    quantity: programmeExercices.quantity,
                    name: exercices.name,
                    zone: exercices.zone,
                    drawing: exercices.drawing,
                    met: exercices.met,
                })
                .from(programmeExercices)
                .innerJoin(
                    programmes,
                    eq(programmes.id, programmeExercices.programmeId)
                )
                .innerJoin(
                    exercices,
                    eq(exercices.id, programmeExercices.exerciceId)
                )
                .where(eq(programmes.userId, userId))
                .orderBy(asc(programmeExercices.position)),
        ])

        return list.map((programme) => ({
            ...programme,
            exercices: items.filter(
                ({ programmeId }) => programmeId === programme.id
            ),
        }))
    }

    create(userId: string, { exercices: items, ...programme }: ProgrammeDto) {
        return db.transaction(async (transaction) => {
            const [created] = await transaction
                .insert(programmes)
                .values({ ...programme, userId })
                .returning(columns)

            await this.saveItems(transaction, userId, created.id, items)

            return { ...created, exercices: items }
        })
    }

    update(
        userId: string,
        id: number,
        { exercices: items, ...programme }: ProgrammeDto
    ) {
        return db.transaction(async (transaction) => {
            const [updated] = await transaction
                .update(programmes)
                .set(programme)
                .where(owned(userId, id))
                .returning(columns)

            if (!updated) throw new NotFoundException('Programme introuvable')

            await transaction
                .delete(programmeExercices)
                .where(eq(programmeExercices.programmeId, id))
            await this.saveItems(transaction, userId, id, items)

            return { ...updated, exercices: items }
        })
    }

    async remove(userId: string, id: number): Promise<void> {
        const deleted = await db
            .delete(programmes)
            .where(owned(userId, id))
            .returning({ id: programmes.id })

        if (!deleted.length) {
            throw new NotFoundException('Programme introuvable')
        }
    }

    // La liste entière est enregistrée, dans l'ordre reçu
    private async saveItems(
        transaction: Transaction,
        userId: string,
        programmeId: number,
        items: ProgrammeExerciceDto[]
    ): Promise<void> {
        if (!items.length) return

        const ids = [...new Set(items.map(({ exerciceId }) => exerciceId))]
        const count = await transaction.$count(
            exercices,
            and(visible(userId), inArray(exercices.id, ids))
        )

        if (count !== ids.length) {
            throw new ConflictException('Exercice introuvable')
        }

        await transaction.insert(programmeExercices).values(
            items.map(({ exerciceId, unit, quantity }, position) => ({
                programmeId,
                exerciceId,
                unit,
                quantity,
                position,
            }))
        )
    }
}
