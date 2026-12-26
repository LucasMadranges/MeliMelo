import { Injectable, NotFoundException } from '@nestjs/common'
import { asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { chats } from '../../database/schema'
import type { ChatDto } from './animaux.dto'
import { PhotosService } from '../photos/photos.service'

@Injectable()
export class ChatsService {
    constructor(private readonly photosService: PhotosService) {}

    list() {
        return db.select().from(chats).orderBy(asc(chats.id))
    }

    async create(chat: ChatDto) {
        const [created] = await db
            .insert(chats)
            .values(chat)
            .returning()
            .catch(conflictOn('foreignKey', 'Photo introuvable'))

        return created
    }

    async update(id: number, chat: ChatDto) {
        const [updated] = await db
            .update(chats)
            .set(chat)
            .where(eq(chats.id, id))
            .returning()
            .catch(conflictOn('foreignKey', 'Photo introuvable'))

        if (!updated) throw new NotFoundException('Chat introuvable')

        await this.photosService.removeUnused()

        return updated
    }

    async remove(id: number): Promise<void> {
        const deleted = await db
            .delete(chats)
            .where(eq(chats.id, id))
            .returning({ id: chats.id })

        if (!deleted.length) throw new NotFoundException('Chat introuvable')

        await this.photosService.removeUnused()
    }

    async assertExists(id: number): Promise<void> {
        if (!(await db.$count(chats, eq(chats.id, id)))) {
            throw new NotFoundException('Chat introuvable')
        }
    }
}
