import {
    AlarmClock,
    Cake,
    Calendar,
    Car,
    Cat,
    Clipboard,
    CreditCard,
    Dumbbell,
    File,
    Gift,
    HeartPlus,
    Landmark,
    ListChecks,
    NotebookTabs,
    PencilRuler,
    Pin,
    Plane,
    PlantPot,
    Receipt,
    Refrigerator,
    ShoppingBasket,
    Trash,
    UsersRound,
    UtensilsCrossed,
    type LucideIcon,
} from '@lucide/vue'

interface Link {
    label: string
    icon: LucideIcon
    path: string
}

interface LinkGroup {
    label: string
    color: string
    links: Link[]
    adminOnly?: boolean
}

export const groups: LinkGroup[] = [
    {
        label: 'Au quotidien',
        color: 'var(--color-amber-soft)',
        links: [
            {
                label: 'Courses',
                icon: ShoppingBasket,
                path: '/courses',
            },
            {
                label: 'Calendrier',
                icon: Calendar,
                path: '/calendrier',
            },
            {
                label: 'Tâches',
                icon: ListChecks,
                path: '/taches',
            },
            {
                label: 'Routines',
                icon: AlarmClock,
                path: '/routines',
            },
            {
                label: 'Notes',
                icon: NotebookTabs,
                path: '/notes',
            },
            {
                label: 'Ordures',
                icon: Trash,
                path: '/ordures',
            },
        ],
    },
    {
        label: 'À table',
        color: 'var(--color-amber-soft)',
        links: [
            {
                label: 'Frigo',
                icon: Refrigerator,
                path: '/frigo',
            },
            {
                label: 'Recettes',
                icon: Receipt,
                path: '/recettes',
            },
            {
                label: 'Menu',
                icon: UtensilsCrossed,
                path: '/menu',
            },
        ],
    },
    {
        label: 'Argent',
        color: 'var(--color-lagoon-soft)',
        links: [
            {
                label: 'Budget',
                icon: Landmark,
                path: '/budgets/suivi',
            },
            {
                label: 'Ardoises',
                icon: Clipboard,
                path: '/ardoises',
            },
            {
                label: 'Fidélité',
                icon: CreditCard,
                path: '/fidelite',
            },
        ],
    },
    {
        label: 'Nous deux',
        color: 'var(--color-rose-soft)',
        links: [
            {
                label: 'Anniversaires',
                icon: Cake,
                path: '/anniversaires',
            },
            {
                label: 'Cadeaux',
                icon: Gift,
                path: '/cadeaux',
            },
            {
                label: 'Voyage',
                icon: Plane,
                path: '/voyage',
            },
            {
                label: 'Bien-être',
                icon: HeartPlus,
                path: '/bien-etre',
            },
            {
                label: 'Animaux',
                icon: Cat,
                path: '/animaux',
            },
            {
                label: 'Fitness',
                icon: Dumbbell,
                path: '/fitness/suivi',
            },
        ],
    },
    {
        label: 'Maison',
        color: 'var(--color-lagoon-soft)',
        links: [
            {
                label: 'Extérieur',
                icon: PlantPot,
                path: '/exterieur',
            },
            {
                label: 'Véhicules',
                icon: Car,
                path: '/vehicule',
            },
            {
                label: 'Documents',
                icon: File,
                path: '/documents',
            },
            {
                label: 'Prestataires',
                icon: PencilRuler,
                path: '/prestataires',
            },
            {
                label: 'Adresses',
                icon: Pin,
                path: '/adresses',
            },
        ],
    },
    {
        label: 'Administration',
        color: 'var(--color-amber-soft)',
        adminOnly: true,
        links: [
            {
                label: 'Utilisateurs',
                icon: UsersRound,
                path: '/administration/utilisateurs',
            },
        ],
    },
]
