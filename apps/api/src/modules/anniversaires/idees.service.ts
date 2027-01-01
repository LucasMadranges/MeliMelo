import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'
import { asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { idees, personnes } from '../../database/schema'
import { getToday } from '../budget/period'
import type { IdeeDto } from './anniversaires.dto'
import { getBirthday, getNextBirthday } from './birthday'
import { PersonnesService } from './personnes.service'

@Injectable()
export class IdeesService {
    constructor(private readonly personnesService: PersonnesService) {}

    // Sur sa propre fiche, on ne voit que ses envies, sans savoir si elles sont
    // déjà achetées
    async list(userId: string, personneId: number) {
        const personne = await this.personnesService.get(personneId)
        const isOwn = personne.userId === userId
        const today = getToday()
        const list = await db
            .select()
            .from(idees)
            .where(eq(idees.personneId, personneId))
            .orderBy(asc(idees.id))

        return list
            .filter(({ authorId }) => !isOwn || authorId === userId)
            .map(({ id, text, details, authorId, boughtFor }) => {
                const isOffered =
                    boughtFor !== null &&
                    getBirthday(personne, boughtFor) < today

                return {
                    id,
                    text,
                    details,
                    isWish: authorId !== null && authorId === personne.userId,
                    boughtFor: isOwn && !isOffered ? null : boughtFor,
                    isOffered,
                }
            })
    }

    async create(userId: string, personneId: number, idee: IdeeDto) {
        await this.personnesService.get(personneId)

        const [created] = await db
            .insert(idees)
            .values({ ...idee, personneId, authorId: userId })
            .returning({ id: idees.id })

        return created
    }

    async update(userId: string, id: number, idee: IdeeDto) {
        await this.getVisible(userId, id)
        await db.update(idees).set(idee).where(eq(idees.id, id))

        return { id }
    }

    async buy(userId: string, id: number, bought: boolean) {
        const { personne, isOwn } = await this.getVisible(userId, id)

        if (isOwn) {
            throw new ForbiddenException('Cette envie est pour toi')
        }

        const next = getNextBirthday(personne, getToday())
        const boughtFor = bought ? Number(next.slice(0, 4)) : null

        await db.update(idees).set({ boughtFor }).where(eq(idees.id, id))

        return { id }
    }

    async remove(userId: string, id: number): Promise<void> {
        const { idee, isOwn } = await this.getVisible(userId, id)

        // Déjà achetée par quelqu'un : elle ne disparaît que pour la personne
        await (isOwn && idee.boughtFor !== null
            ? db.update(idees).set({ authorId: null }).where(eq(idees.id, id))
            : db.delete(idees).where(eq(idees.id, id)))
    }

    // Une idée cachée répond comme si elle n'existait pas
    private async getVisible(userId: string, id: number) {
        const [found] = await db
            .select({ idee: idees, personne: personnes })
            .from(idees)
            .innerJoin(personnes, eq(personnes.id, idees.personneId))
            .where(eq(idees.id, id))
        const isOwn = found?.personne.userId === userId

        if (!found || (isOwn && found.idee.authorId !== userId)) {
            throw new NotFoundException('Idée introuvable')
        }

        return { ...found, isOwn }
    }
}
