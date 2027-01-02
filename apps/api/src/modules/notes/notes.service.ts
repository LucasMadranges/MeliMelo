import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'
import { and, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { pageEdits, pages, user } from '../../database/schema'
import { PhotosService } from '../photos/photos.service'
import {
    emptyContent,
    findExtract,
    getPhotoIds,
    getText,
    type PageContent,
} from './content'
import type { NewPageDto, PageDto, PlaceDto } from './notes.dto'

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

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
                ...summary,
                content: pages.content,
                version: pages.version,
            })
            .from(pages)
            .leftJoin(user, eq(user.id, pages.updatedBy))
            .where(and(eq(pages.id, id), isVisible(userId)))

        if (!page) throw new NotFoundException('Page introuvable')

        return page
    }

    async create(
        userId: string,
        { title, parentId, isPrivate, content = emptyContent() }: NewPageDto
    ) {
        const page = {
            title,
            parentId,
            ownerId: await this.getOwner(userId, parentId, isPrivate),
            updatedBy: userId,
            ...(await this.describe(userId, content)),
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

    async update(userId: string, id: number, page: PageDto) {
        const { title, content, version } = page
        await this.get(userId, id)

        const { photoIds, ...change } = await this.describe(userId, content)
        await db.transaction(async (transaction) => {
            const [updated] = await transaction
                .update(pages)
                .set({
                    ...change,
                    title,
                    photoIds: sql`array(select distinct unnest(${pages.photoIds} || ${sql.param(photoIds, pages.photoIds)}))`,
                    version: version + 1,
                    updatedAt: new Date(),
                    updatedBy: userId,
                })
                .where(and(eq(pages.id, id), eq(pages.version, version)))
                .returning({ id: pages.id })

            if (!updated) {
                throw new ConflictException(
                    "Cette page vient d'être modifiée ailleurs"
                )
            }

            await this.recordEdit(transaction, userId, id)
        })

        return this.get(userId, id)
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

    private async describe(userId: string, content: PageContent) {
        return {
            content,
            text: getText(content),
            photoIds: await this.photosService.keepVisible(
                userId,
                getPhotoIds(content)
            ),
        }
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
