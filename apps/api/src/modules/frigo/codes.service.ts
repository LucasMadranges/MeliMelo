import {
    Injectable,
    NotFoundException,
    ServiceUnavailableException,
} from '@nestjs/common'
import { eq, sql } from 'drizzle-orm'
import { db } from '../../database/database'
import { codesBarres, ingredients } from '../../database/schema'
import {
    IngredientsService,
    type Transaction,
} from '../ingredients/ingredients.service'
import { fromBase, type Item, type Quantity } from '../ingredients/quantity'

const URL = 'https://world.openfoodfacts.org/api/v2/product'
const FIELDS =
    'product_name,product_name_fr,product_quantity,product_quantity_unit'
const TIMEOUT = 5000
const MAX_NAME = 60

interface Product {
    product_name?: string
    product_name_fr?: string
    product_quantity?: string | number
    product_quantity_unit?: string
}

function getQuantity(product: Product): Quantity {
    const amount = Number(product.product_quantity)
    const unit = product.product_quantity_unit

    return amount > 0 &&
        Number.isFinite(amount) &&
        (unit === 'g' || unit === 'ml')
        ? fromBase(amount, unit)
        : { quantity: null, unit: 'piece' }
}

@Injectable()
export class CodesService {
    constructor(private readonly ingredientsService: IngredientsService) {}

    // Le nom choisi dans l'app passe avant celui d'Open Food Facts
    async find(code: string) {
        const [known] = await db
            .select({
                code: codesBarres.code,
                name: ingredients.name,
                quantity: codesBarres.quantity,
                unit: codesBarres.unit,
            })
            .from(codesBarres)
            .innerJoin(
                ingredients,
                eq(ingredients.id, codesBarres.ingredientId)
            )
            .where(eq(codesBarres.code, code))

        if (known) return known

        const product = await this.fetchProduct(code)
        const name = (product?.product_name_fr || product?.product_name || '')
            .trim()
            .slice(0, MAX_NAME)
            .trim()

        if (!product || !name) throw new NotFoundException('Produit inconnu')

        return { code, name, ...getQuantity(product) }
    }

    // La quantité du premier scan est gardée : 6 L achetés en une fois ne
    // changent pas la taille de la bouteille
    async save(
        transaction: Transaction,
        code: string,
        { name, quantity, unit }: Item
    ): Promise<void> {
        const ids = await this.ingredientsService.getIds(transaction, [name])
        const ingredientId = ids.get(name.toLowerCase())!

        await transaction
            .insert(codesBarres)
            .values({ code, ingredientId, quantity, unit })
            .onConflictDoUpdate({
                target: codesBarres.code,
                set: {
                    ingredientId,
                    quantity: sql`coalesce(${codesBarres.quantity}, excluded.quantity)`,
                    unit: sql`case when ${codesBarres.quantity} is null then excluded.unit else ${codesBarres.unit} end`,
                },
            })
    }

    private async fetchProduct(code: string): Promise<Product | undefined> {
        try {
            const response = await fetch(`${URL}/${code}?fields=${FIELDS}`, {
                headers: { 'User-Agent': 'private-pantry-app/1.0' },
                signal: AbortSignal.timeout(TIMEOUT),
            })

            if (response.status === 404) return undefined
            if (!response.ok) throw new Error(`${response.status}`)

            const body = (await response.json()) as { product?: Product }

            return body.product
        } catch {
            throw new ServiceUnavailableException(
                'Open Food Facts ne répond pas, écris le nom du produit'
            )
        }
    }
}
