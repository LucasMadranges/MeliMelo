import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'
import { and, asc, eq, isNull, or, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { exercices, programmeExercices } from '../../database/schema'
import type { ExerciceDto } from './fitness.dto'

const columns = {
    id: exercices.id,
    name: exercices.name,
    zone: exercices.zone,
    drawing: exercices.drawing,
    met: exercices.met,
    custom: sql<boolean>`${exercices.userId} is not null`,
}

const owned = (userId: string, id: number) =>
    and(eq(exercices.userId, userId), eq(exercices.id, id))

// Les exercices de base et ceux de la personne
export const visible = (userId: string) =>
    or(isNull(exercices.userId), eq(exercices.userId, userId))

@Injectable()
export class ExercicesService {
    list(userId: string) {
        return db
            .select(columns)
            .from(exercices)
            .where(visible(userId))
            .orderBy(asc(exercices.name))
    }

    async create(userId: string, exercice: ExerciceDto) {
        const met = await this.getMet(exercice.drawing)
        const [created] = await db
            .insert(exercices)
            .values({ ...exercice, met, userId })
            .returning(columns)

        return created
    }

    async update(userId: string, id: number, exercice: ExerciceDto) {
        const met = await this.getMet(exercice.drawing)
        const [updated] = await db
            .update(exercices)
            .set({ ...exercice, met })
            .where(owned(userId, id))
            .returning(columns)

        if (!updated) throw new NotFoundException('Exercice introuvable')

        return updated
    }

    async remove(userId: string, id: number): Promise<void> {
        const isUsed = await db.$count(
            programmeExercices,
            eq(
                programmeExercices.exerciceId,
                db
                    .select({ id: exercices.id })
                    .from(exercices)
                    .where(owned(userId, id))
            )
        )

        if (isUsed) {
            throw new ConflictException(
                'Cet exercice est utilisé dans un programme'
            )
        }

        const deleted = await db
            .delete(exercices)
            .where(owned(userId, id))
            .returning({ id: exercices.id })

        if (!deleted.length) throw new NotFoundException('Exercice introuvable')
    }

    // L'effort est celui de l'exercice de base qui a le même dessin
    private async getMet(drawing: string): Promise<number> {
        const [base] = await db
            .select({ met: exercices.met })
            .from(exercices)
            .where(
                and(isNull(exercices.userId), eq(exercices.drawing, drawing))
            )

        if (!base) throw new BadRequestException('Choisis un dessin')

        return base.met
    }
}
