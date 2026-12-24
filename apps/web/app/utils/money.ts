const formatter = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
})

const roundFormatter = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
})

// Les montants sont en centimes partout, en euros seulement à l'écran
export const formatAmount = (cents: number) => formatter.format(cents / 100)

// Sans les centimes quand le montant est rond : 110 €
export const formatShortAmount = (cents: number) =>
    cents % 100 === 0 ? roundFormatter.format(cents / 100) : formatAmount(cents)

export const amountToInput = (cents: number) =>
    (cents / 100).toFixed(2).replace('.', ',')

export function parseAmount(value: string): number | null {
    const amount = value.replace(/[\s€]/g, '').replace(',', '.')

    if (!/^\d+(\.\d{1,2})?$/.test(amount)) return null

    return Math.round(Number(amount) * 100) || null
}

// Pourcentages entiers dont la somme fait toujours 100
export function getShares(totals: number[]): number[] {
    const sum = totals.reduce((total, value) => total + value, 0)
    const exact = totals.map((value) => (value / sum) * 100)
    const shares = exact.map(Math.floor)
    const missing = 100 - shares.reduce((total, value) => total + value, 0)

    exact
        .map((value, index) => ({ index, rest: value % 1 }))
        .sort((a, b) => b.rest - a.rest)
        .slice(0, missing)
        .forEach(({ index }) => shares[index]!++)

    return shares
}
