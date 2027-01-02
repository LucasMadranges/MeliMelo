import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'
import { and, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { encodeStateAsUpdate } from 'yjs'
import { db } from '../../database/database'
import { pageEdits, pages, user } from '../../database/schema'
import { PhotosService } from '../photos/photos.service'
import { emptyContent, findExtract, getText } from './content'
import { type PageDocument, toDocument } from './document'
import type { NewPageDto, PlaceDto } from './notes.dto'

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

export interface PageEdit {
    userId: string
    // Photos ajoutées
    photoIds: number[]
}

const MAX_RECENT = 5

const isVisible = (userId: string) =>
    or(isNull(pages.ownerId), eq(pages.ownerId, userId))

const summary = {
    id: pages.id,
    parentId: pages.parentId,
    title: pages.title,
    icon: pages.icon,
    isPrivate: sql<boolean>`${pages.ownerId} is not null`,
    updatedAt: pages.updatedAt,
    updatedBy: user.firstName,
}

@Injectable()
export class NotesService {
    constructor(private readonly photosService: PhotosService) {}

    list(userId: string) {
        return db
            .select(summary)
            .from(pages)
            .leftJoin(user, eq(user.id, pages.updatedBy))
            .where(isVisible(userId))
            .orderBy(desc(pages.updatedAt), desc(pages.id))
    }

    listRecent(userId: string) {
        return db
            .select({
                id: pages.id,
                title: pages.title,
                icon: pages.icon,
                isPrivate: summary.isPrivate,
                editedAt: pageEdits.editedAt,
            })
            .from(pageEdits)
            .innerJoin(pages, eq(pages.id, pageEdits.pageId))
            .where(and(eq(pageEdits.userId, userId), isVisible(userId)))
            .orderBy(desc(pageEdits.editedAt), desc(pages.id))
            .limit(MAX_RECENT)
    }

    async search(userId: string, query: string) {
        if (!query.trim()) return []

        const list = await db
            .select({
                id: pages.id,
                title: pages.title,
                icon: pages.icon,
                isPrivate: summary.isPrivate,
                text: pages.text,
            })
            .from(pages)
            .where(isVisible(userId))
            .orderBy(desc(pages.updatedAt))

        return list
            .map(({ text, ...page }) => ({
                ...page,
                extract: findExtract(text, query),
            }))
            .filter(
                ({ title, extract }) =>
                    extract !== null || findExtract(title, query) !== null
            )
    }

    async get(userId: string, id: number) {
        const [page] = await db
            .select({
                id: pages.id,
                title: pages.title,
                content: pages.content,
                state: pages.state,
                isPrivate: summary.isPrivate,
            })
            .from(pages)
            .where(and(eq(pages.id, id), isVisible(userId)))

        if (!page) throw new NotFoundException('Page introuvable')

        return page
    }

    async create(userId: string, { title, parentId, isPrivate }: NewPageDto) {
        const page = {
            title,
            parentId,
            ownerId: await this.getOwner(userId, parentId, isPrivate),
            updatedBy: userId,
            content: emptyContent(),
            text: '',
        }

        return db.transaction(async (transaction) => {
            const [created] = await transaction
                .insert(pages)
                .values(page)
                .returning({ id: pages.id })
            await this.recordEdit(transaction, userId, created.id)

            return created
        })
    }

    // Une note d'avant l'écriture à deux est convertie à sa première ouverture
    async getState(userId: string, id: number): Promise<Uint8Array> {
        const { title, content, state } = await this.get(userId, id)
        if (state) return state

        const converted = encodeStateAsUpdate(toDocument(title, content))
        await db.update(pages).set({ state: converted }).where(eq(pages.id, id))

        return converted
    }

    // edits : ce que chacun a fait depuis le dernier enregistrement
    async save(
        id: number,
        { title, content }: PageDocument,
        state: Uint8Array,
        edits: PageEdit[]
    ): Promise<void> {
        const photoIds = (
            await Promise.all(
                edits
                    .filter((edit) => edit.photoIds.length)
                    .map((edit) =>
                        this.photosService.keepVisible(
                            edit.userId,
                            edit.photoIds
                        )
                    )
            )
        ).flat()

        await db.transaction(async (transaction) => {
            const [saved] = await transaction
                .update(pages)
                .set({
                    state,
                    ...(edits.length && {
                        title,
                        content,
                        text: getText(content),
                        photoIds: sql`array(select distinct unnest(${pages.photoIds} || ${sql.param(photoIds, pages.photoIds)}))`,
                        updatedAt: new Date(),
                        updatedBy: edits.at(-1)!.userId,
                    }),
                })
                .where(eq(pages.id, id))
                .returning({ id: pages.id })
            // Supprimée entre-temps
            if (!saved) return

            for (const userId of new Set(edits.map((edit) => edit.userId))) {
                await this.recordEdit(transaction, userId, id)
            }
        })
    }

    async setIcon(userId: string, id: number, icon: string | null) {
        await this.get(userId, id)
        await db.update(pages).set({ icon }).where(eq(pages.id, id))

        return { id }
    }

    async move(userId: string, id: number, { parentId, isPrivate }: PlaceDto) {
        await this.get(userId, id)
        const ownerId = await this.getOwner(userId, parentId, isPrivate)
        const ids = await this.getTree(id)

        if (parentId !== null && ids.includes(parentId)) {
            throw new BadRequestException(
                'Une page ne peut pas aller dans ses propres sous-pages'
            )
        }

        await db.transaction(async (transaction) => {
            await transaction
                .update(pages)
                .set({ ownerId })
                .where(inArray(pages.id, ids))
            await transaction
                .update(pages)
                .set({ parentId })
                .where(eq(pages.id, id))
        })

        return { id }
    }

    async remove(userId: string, id: number): Promise<void> {
        await this.get(userId, id)
        await db.delete(pages).where(eq(pages.id, id))
        await this.photosService.removeUnused()
    }

    private async recordEdit(
        transaction: Transaction,
        userId: string,
        pageId: number
    ): Promise<void> {
        const editedAt = new Date()

        await transaction
            .insert(pageEdits)
            .values({ userId, pageId, editedAt })
            .onConflictDoUpdate({
                target: [pageEdits.userId, pageEdits.pageId],
                set: { editedAt },
            })
    }

    // Une sous-page est dans le même espace que sa page
    private async getOwner(
        userId: string,
        parentId: number | null,
        isPrivate: boolean
    ): Promise<string | null> {
        const parent =
            parentId === null ? { isPrivate } : await this.get(userId, parentId)

        return parent.isPrivate ? userId : null
    }

    private async getTree(id: number): Promise<number[]> {
        const { rows } = await db.execute<{ id: number }>(sql`
            with recursive tree as (
                select id from pages where id = ${id}
                union
                select pages.id from pages join tree on pages.parent_id = tree.id
            )
            select id from tree
        `)

        return rows.map((row) => row.id)
    }
}
