import type {
    Article,
    KnownIngredient,
    Rayon,
    RepasPrevu,
} from './courses.type'
import { plural } from './fitness'
import { formatWeekDay } from './recettes'

// Dans l'ordre où on traverse le magasin
export const rayons: Record<Rayon, string> = {
    'fruits-legumes': 'Fruits et légumes',
    frais: 'Frais',
    'viandes-poissons': 'Viandes et poissons',
    epicerie: 'Épicerie',
    boulangerie: 'Boulangerie',
    surgeles: 'Surgelés',
    boissons: 'Boissons',
    maison: 'Maison',
    animaux: 'Animaux',
    autre: 'Autre',
}

export function groupArticles(articles: Article[]) {
    const left = articles.filter(({ checked }) => !checked)

    return {
        rayons: (Object.keys(rayons) as Rayon[])
            .map((rayon) => ({
                rayon,
                label: rayons[rayon],
                articles: left.filter((article) => article.rayon === rayon),
            }))
            .filter((group) => group.articles.length),
        basket: articles.filter(({ checked }) => checked),
    }
}

export const findRayon = (known: KnownIngredient[], name: string): Rayon =>
    known.find((item) => item.name.toLowerCase() === name.trim().toLowerCase())
        ?.rayon ?? 'autre'

export const describeRepas = ({ date, moment, servings, added }: RepasPrevu) =>
    [
        `${formatWeekDay(date)}, ${moment}`,
        plural(servings, 'personne'),
        added ? 'déjà ajouté' : '',
    ]
        .filter(Boolean)
        .join(' · ')

export function describeEnd(basket: number, left: number): string {
    const removed =
        basket === 1
            ? "L'article du panier sera retiré de la liste."
            : `Les ${basket} articles du panier seront retirés de la liste.`

    if (!left) return removed

    return left === 1
        ? `${removed} L'autre y reste pour la prochaine fois.`
        : `${removed} Les ${left} autres y restent pour la prochaine fois.`
}
