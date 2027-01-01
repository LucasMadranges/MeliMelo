import {
    BadGatewayException,
    BadRequestException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common'
import { eq, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { db } from '../../database/database'
import {
    chats,
    personnes,
    photos,
    plats,
    produits,
    user,
} from '../../database/schema'
import { StorageService } from '../storage/storage.service'

const JPEG_START = Buffer.from([0xff, 0xd8, 0xff])

@Injectable()
export class PhotosService {
    private readonly logger = new Logger(PhotosService.name)

    constructor(private readonly storageService: StorageService) {}

    async get(id: number): Promise<Uint8Array> {
        const [photo] = await db
            .select({ key: photos.key })
            .from(photos)
            .where(eq(photos.id, id))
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
