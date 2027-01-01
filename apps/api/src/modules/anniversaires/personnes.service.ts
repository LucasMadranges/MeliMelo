import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'
import { asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { personnes, user } from '../../database/schema'
import { getToday } from '../budget/period'
import { PhotosService } from '../photos/photos.service'
import type { PersonneDto } from './anniversaires.dto'
import { getNextBirthday, isRealDate } from './birthday'

const onUnknown = conflictOn('foreignKey', 'Photo ou compte introuvable')
const onLinked = conflictOn('unique', 'Ce compte a déjà une fiche')

@Injectable()
export class PersonnesService {
    constructor(private readonly photosService: PhotosService) {}

    async list() {
        const today = getToday()
        const list = await db.select().from(personnes)

        return list
            .map((personne) => ({
                ...personne,
                next: getNextBirthday(personne, today),
            }))
            .sort(
                (a, b) =>
                    a.next.localeCompare(b.next) ||
                    a.name.localeCompare(b.name, 'fr')
            )
    }

    // Pour associer une fiche à un compte
    listComptes() {
        return db
            .select({ id: user.id, firstName: user.firstName })
            .from(user)
            .orderBy(asc(user.firstName))
    }

    async get(id: number) {
        const [personne] = await db
            .select()
            .from(personnes)
            .where(eq(personnes.id, id))

        if (!personne) throw new NotFoundException('Personne introuvable')

        return personne
    }

    async create(personne: PersonneDto) {
        this.assertDate(personne)

        const [created] = await db
            .insert(personnes)
            .values(personne)
            .returning({ id: personnes.id })
            .catch(onUnknown)
            .catch(onLinked)

        return created
    }

    async update(userId: string, id: number, personne: PersonneDto) {
        this.assertDate(personne)

        // Sinon, il suffirait de se dissocier pour voir ses cadeaux
        if (
            (await this.get(id)).userId === userId &&
            personne.userId !== userId
        ) {
            throw new ForbiddenException(
                "C'est ta fiche : seule une autre personne peut changer son compte"
            )
        }

        await db
            .update(personnes)
            .set(personne)
            .where(eq(personnes.id, id))
            .catch(onUnknown)
            .catch(onLinked)
        await this.photosService.removeUnused()

        return { id }
    }

    async remove(userId: string, id: number): Promise<void> {
        // Les idées des autres partiraient avec, sans qu'ils le sachent
        if ((await this.get(id)).userId === userId) {
            throw new ForbiddenException(
                "C'est ta fiche : seule une autre personne peut la supprimer"
            )
        }

        await db.delete(personnes).where(eq(personnes.id, id))
        await this.photosService.removeUnused()
    }

    private assertDate(personne: PersonneDto): void {
        if (!isRealDate(personne, getToday())) {
            throw new BadRequestException("La date n'est pas valide")
        }
    }
}
