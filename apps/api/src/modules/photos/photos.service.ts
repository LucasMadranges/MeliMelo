import {
    BadGatewayException,
    BadRequestException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { db } from '../../database/database'
import {
    chats,
    medicaments,
    pages,
    personnes,
    photos,
    plats,
    produits,
    user,
} from '../../database/schema'
import { StorageService } from '../storage/storage.service'

// Une photo qui n'est que dans les notes privées de l'autre reste cachée
const isVisible = (userId: string) => sql`(
    not exists (select from ${pages} where ${photos.id} = any(${pages.photoIds}))
    or exists (
        select from ${pages} where ${photos.id} = any(${pages.photoIds})
        and (${pages.ownerId} is null or ${pages.ownerId} = ${userId})
    )
)`

const JPEG_START = Buffer.from([0xff, 0xd8, 0xff])

@Injectable()
export class PhotosService {
    private readonly logger = new Logger(PhotosService.name)

    constructor(private readonly storageService: StorageService) {}

    // Retire les photos que la personne n'a pas le droit de voir
    async keepVisible(userId: string, ids: number[]): Promise<number[]> {
        if (!ids.length) return []

        const visible = await db
            .select({ id: photos.id })
            .from(photos)
            .where(and(inArray(photos.id, ids), isVisible(userId)))

        return visible.map(({ id }) => id)
    }

    async get(userId: string, id: number): Promise<Uint8Array> {
        const [photo] = await db
            .select({ key: photos.key })
            .from(photos)
            .where(and(eq(photos.id, id), isVisible(userId)))
        const data = photo && (await this.storageService.get(photo.key))

        if (!data) throw new NotFoundException('Photo introuvable')

        return data
    }

    async create(data: Buffer) {
        if (!data.subarray(0, 3).equals(JPEG_START)) {
            throw new BadRequestException("Ce fichier n'est pas une photo")
        }

        const key = randomUUID()

        try {
            await this.storageService.save(key, data, 'image/jpeg')
        } catch (error) {
            this.logger.error(error)

            throw new BadGatewayException(
                "La photo n'a pas pu être enregistrée, réessaie plus tard"
            )
        }

        const [created] = await db
            .insert(photos)
            .values({ key })
            .returning({ id: photos.id })

        return created
    }

    // Garde les photos récentes : leur formulaire est peut-être encore ouvert
    async removeUnused(): Promise<void> {
        const removed = await db
            .delete(photos)
            .where(
                sql`${photos.createdAt} < now() - interval '1 hour'
                and not exists (select from ${chats} where ${chats.photoId} = ${photos.id})
                and not exists (select from ${medicaments} where ${medicaments.photoId} = ${photos.id})
                and not exists (select from ${pages} where ${photos.id} = any(${pages.photoIds}))
                and not exists (select from ${personnes} where ${personnes.photoId} = ${photos.id})
                and not exists (select from ${plats} where ${plats.photoId} = ${photos.id})
                and not exists (select from ${produits} where ${produits.photoId} = ${photos.id})
                and not exists (select from ${user} where ${user.photoId} = ${photos.id})`
            )
            .returning({ key: photos.key })

        // Un fichier resté dans le stockage ne doit pas bloquer l'enregistrement
        await Promise.all(
            removed.map(({ key }) =>
                this.storageService
                    .remove(key)
                    .catch((error) => this.logger.error(error))
            )
        )
    }
}
