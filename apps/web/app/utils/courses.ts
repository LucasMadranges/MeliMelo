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
    pharmacie: 'Pharmacie',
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
