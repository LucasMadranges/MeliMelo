import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import { produits } from '../../database/schema'
import type { ProduitDto } from './animaux.dto'
import { ChatsService } from './chats.service'
import { PhotosService } from '../photos/photos.service'

const columns = {
    id: produits.id,
    kind: produits.kind,
    name: produits.name,
    details: produits.details,
    quantity: produits.quantity,
    status: produits.status,
    photoId: produits.photoId,
}

const inChat = (chatId: number, id: number) =>
    and(eq(produits.chatId, chatId), eq(produits.id, id))

@Injectable()
export class ProduitsService {
    constructor(
        private readonly chatsService: ChatsService,
        private readonly photosService: PhotosService
    ) {}

    list(chatId: number) {
        return db
            .select(columns)
            .from(produits)
            .where(eq(produits.chatId, chatId))
            .orderBy(asc(produits.name))
    }

    async create(chatId: number, item: ProduitDto) {
        await this.chatsService.assertExists(chatId)

        const [created] = await db
            .insert(produits)
            .values({ ...item, chatId })
            .returning(columns)
            .catch(conflictOn('foreignKey', 'Photo introuvable'))

        return created
    }

    async update(chatId: number, id: number, item: ProduitDto) {
        const [updated] = await db
            .update(produits)
            .set(item)
            .where(inChat(chatId, id))
            .returning(columns)
            .catch(conflictOn('foreignKey', 'Photo introuvable'))

        if (!updated) throw new NotFoundException('Produit introuvable')

        await this.photosService.removeUnused()

        return updated
    }

    async remove(chatId: number, id: number): Promise<void> {
        const deleted = await db
            .delete(produits)
            .where(inChat(chatId, id))
            .returning({ id: produits.id })

        if (!deleted.length) throw new NotFoundException('Produit introuvable')

        await this.photosService.removeUnused()
    }
}
