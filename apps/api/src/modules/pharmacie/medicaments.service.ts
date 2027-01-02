import { Injectable, NotFoundException } from '@nestjs/common'
import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { conflictOn } from '../../database/errors'
import {
    articles,
    medicamentBoites,
    medicamentCodes,
    medicaments,
} from '../../database/schema'
import { ArticlesService } from '../courses/articles.service'
import type { Transaction } from '../ingredients/ingredients.service'
import { PhotosService } from '../photos/photos.service'
import { OfficielsService } from './officiels.service'
import type { BoiteDto, FicheDto, MedicamentDto } from './pharmacie.dto'

type Medicament = typeof medicaments.$inferSelect
type Boite = typeof medicamentBoites.$inferSelect

const onSameName = conflictOn(
    'unique',
    'Ce médicament a déjà une fiche, ouvre-la pour ajouter une boîte'
)
const onUnknownPhoto = conflictOn('foreignKey', 'Photo introuvable')

const byDate = sql`${medicamentBoites.expiresOn} asc nulls last`

// Sans quantité, on considère qu'il en reste assez
function isLow({ threshold }: Medicament, boites: Boite[]): boolean {
    if (!boites.length) return true
    if (threshold === null) return false

    return (
        boites.every(({ quantity }) => quantity !== null) &&
        boites.reduce((total, { quantity }) => total + quantity!, 0) <=
            threshold
    )
}

@Injectable()
export class MedicamentsService {
    constructor(
        private readonly articlesService: ArticlesService,
        private readonly officielsService: OfficielsService,
        private readonly photosService: PhotosService
    ) {}

    async list() {
        const [list, boites] = await Promise.all([
            db
                .select()
                .from(medicaments)
                .orderBy(asc(sql`lower(${medicaments.name})`)),
            db
                .select()
                .from(medicamentBoites)
                .orderBy(byDate, asc(medicamentBoites.id)),
        ])

        return list.map((medicament) => {
            const own = boites.filter(
                ({ medicamentId }) => medicamentId === medicament.id
            )
            return {
                id: medicament.id,
                name: medicament.name,
                unit: medicament.unit,
                usages: medicament.usages,
                threshold: medicament.threshold,
                notes: medicament.notes,
                photoId: medicament.photoId,
                isLow: isLow(medicament, own),
                isOrdered: medicament.articleId !== null,
                boites: own.map(({ id, quantity, expiresOn }) => ({
                    id,
                    quantity,
                    expiresOn,
                })),
            }
        })
    }

    // Le nom choisi dans l'app passe avant celui de la base publique
    async findCode(code: string) {
        const [known] = await db
            .select({
                code: medicamentCodes.code,
                medicamentId: medicaments.id,
                name: medicaments.name,
                quantity: medicamentCodes.quantity,
                unit: medicaments.unit,
            })
            .from(medicamentCodes)
            .innerJoin(
                medicaments,
                eq(medicaments.id, medicamentCodes.medicamentId)
            )
            .where(eq(medicamentCodes.code, code))

        if (known) return known

        const officiel = await this.officielsService.find(code)

        if (!officiel) throw new NotFoundException('Médicament inconnu')

        const [same] = await db
            .select({ id: medicaments.id, unit: medicaments.unit })
            .from(medicaments)
            .where(
                eq(sql`lower(${medicaments.name})`, officiel.name.toLowerCase())
            )

        return {
            code,
            medicamentId: same?.id ?? null,
            ...officiel,
            // Une fiche comptée en boîtes ne se complète pas en comprimés
            ...(same && same.unit !== officiel.unit
                ? { unit: same.unit, quantity: null }
                : {}),
        }
    }

    create({ quantity, expiresOn, code, ...fiche }: MedicamentDto) {
        return db.transaction(async (transaction) => {
            const [medicament] = await transaction
                .insert(medicaments)
                .values(fiche)
                .returning()
                .catch(onSameName)
                .catch(onUnknownPhoto)
            const { id } = medicament

            await transaction
                .insert(medicamentBoites)
                .values({ medicamentId: id, quantity, expiresOn })
            if (code) await this.saveCode(transaction, id, code, quantity)
            await this.orderIfLow(transaction, medicament)

            return { id }
        })
    }

    async update(id: number, fiche: FicheDto) {
        await db.transaction(async (transaction) => {
            await this.lock(transaction, id)

            const [medicament] = await transaction
                .update(medicaments)
                .set(fiche)
                .where(eq(medicaments.id, id))
                .returning()
                .catch(onSameName)
                .catch(onUnknownPhoto)
            await this.orderIfLow(transaction, medicament)
        })
        await this.photosService.removeUnused()

        return { id }
    }

    async remove(id: number): Promise<void> {
        await db.transaction(async (transaction) => {
            const medicament = await this.lock(transaction, id)

            await this.cancelOrder(transaction, medicament)
            await transaction.delete(medicaments).where(eq(medicaments.id, id))
        })
        await this.photosService.removeUnused()
    }

    // Une boîte rangée : il n'est plus à acheter
    addBoite(id: number, { quantity, expiresOn, code }: BoiteDto) {
        return db.transaction(async (transaction) => {
            const medicament = await this.lock(transaction, id)
            const [same] = await transaction
                .select()
                .from(medicamentBoites)
                .where(
                    and(
                        eq(medicamentBoites.medicamentId, id),
                        expiresOn
                            ? eq(medicamentBoites.expiresOn, expiresOn)
                            : isNull(medicamentBoites.expiresOn)
                    )
                )

            if (same && same.quantity !== null && quantity !== null) {
                await transaction
                    .update(medicamentBoites)
                    .set({ quantity: same.quantity + quantity })
                    .where(eq(medicamentBoites.id, same.id))
            } else {
                await transaction
                    .insert(medicamentBoites)
                    .values({ medicamentId: id, quantity, expiresOn })
            }

            if (code) await this.saveCode(transaction, id, code, quantity)
            await this.cancelOrder(transaction, medicament)

            return { id }
        })
    }

    async updateBoite(boiteId: number, { quantity, expiresOn }: BoiteDto) {
        await this.changeBoite(boiteId, (transaction) =>
            transaction
                .update(medicamentBoites)
                .set({ quantity, expiresOn })
                .where(eq(medicamentBoites.id, boiteId))
        )

        return { id: boiteId }
    }

    async removeBoite(boiteId: number): Promise<void> {
        await this.changeBoite(boiteId, (transaction) =>
            transaction
                .delete(medicamentBoites)
                .where(eq(medicamentBoites.id, boiteId))
        )
    }

    // Il n'y en a plus : la fiche reste, pour en reprendre
    async finish(id: number): Promise<void> {
        await db.transaction(async (transaction) => {
            const medicament = await this.lock(transaction, id)

            await transaction
                .delete(medicamentBoites)
                .where(eq(medicamentBoites.medicamentId, id))
            await this.order(transaction, medicament)
        })
    }

    async addToCourses(id: number): Promise<void> {
        await db.transaction(async (transaction) =>
            this.order(transaction, await this.lock(transaction, id))
        )
    }

    private async changeBoite(
        boiteId: number,
        change: (transaction: Transaction) => Promise<unknown>
    ): Promise<void> {
        await db.transaction(async (transaction) => {
            const [boite] = await transaction
                .select()
                .from(medicamentBoites)
                .where(eq(medicamentBoites.id, boiteId))

            if (!boite) throw new NotFoundException('Boîte introuvable')

            const medicament = await this.lock(transaction, boite.medicamentId)

            await change(transaction)
            await this.orderIfLow(transaction, medicament)
        })
    }

    // Deux changements en même temps n'ajoutent pas deux articles
    private async lock(transaction: Transaction, id: number) {
        const [medicament] = await transaction
            .select()
            .from(medicaments)
            .where(eq(medicaments.id, id))
            .for('update')

        if (!medicament) throw new NotFoundException('Médicament introuvable')

        return medicament
    }

    private async orderIfLow(
        transaction: Transaction,
        medicament: Medicament
    ): Promise<void> {
        const boites = await transaction
            .select()
            .from(medicamentBoites)
            .where(eq(medicamentBoites.medicamentId, medicament.id))

        if (!isLow(medicament, boites)) {
            await this.cancelOrder(transaction, medicament)
        } else if (medicament.threshold !== null && !medicament.ordered) {
            await this.order(transaction, medicament)
        }
    }

    private async order(
        transaction: Transaction,
        { id, name, articleId }: Medicament
    ): Promise<void> {
        if (articleId !== null) return

        const created = await this.articlesService.addToRayon(
            transaction,
            { name, quantity: null, unit: 'piece' },
            'pharmacie'
        )

        await transaction
            .update(medicaments)
            .set({ articleId: created, ordered: true })
            .where(eq(medicaments.id, id))
    }

    // Un article déjà dans le panier y reste, jusqu'à la fin des courses
    private async cancelOrder(
        transaction: Transaction,
        { id, articleId }: Medicament
    ): Promise<void> {
        await transaction
            .update(medicaments)
            .set({ ordered: false })
            .where(eq(medicaments.id, id))

        if (articleId === null) return

        await transaction
            .delete(articles)
            .where(and(eq(articles.id, articleId), eq(articles.checked, false)))
    }

    private async saveCode(
        transaction: Transaction,
        medicamentId: number,
        code: string,
        quantity: number | null
    ): Promise<void> {
        await transaction
            .insert(medicamentCodes)
            .values({ code, medicamentId, quantity })
            .onConflictDoUpdate({
                target: medicamentCodes.code,
                set: {
                    medicamentId,
                    quantity: sql`coalesce(${medicamentCodes.quantity}, excluded.quantity)`,
                },
            })
    }
}
