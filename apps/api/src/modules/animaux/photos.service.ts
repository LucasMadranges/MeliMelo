import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'
import { eq, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { chats, photos, produits } from '../../database/schema'

const JPEG_START = Buffer.from([0xff, 0xd8, 0xff])

@Injectable()
export class PhotosService {
    async get(id: number): Promise<Buffer> {
        const [photo] = await db
            .select({ data: photos.data })
            .from(photos)
            .where(eq(photos.id, id))

        if (!photo) throw new NotFoundException('Photo introuvable')

        return photo.data
    }

    async create(data: Buffer) {
        if (!data.subarray(0, 3).equals(JPEG_START)) {
            throw new BadRequestException("Ce fichier n'est pas une photo")
        }

        const [created] = await db
            .insert(photos)
            .values({ data })
            .returning({ id: photos.id })

        return created
    }

    // Garde les photos récentes : leur formulaire est peut-être encore ouvert
    async removeUnused(): Promise<void> {
        await db.delete(photos).where(
            sql`${photos.createdAt} < now() - interval '1 hour'
                and not exists (select from ${chats} where ${chats.photoId} = ${photos.id})
                and not exists (select from ${produits} where ${produits.photoId} = ${photos.id})`
        )
    }
}
