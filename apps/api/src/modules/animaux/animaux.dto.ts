import { applyDecorators } from '@nestjs/common'
import {
    IsBoolean,
    IsIn,
    IsInt,
    IsOptional,
    Matches,
    Max,
    Min,
    ValidateBy,
} from 'class-validator'
import { IsDate, IsName, IsOptionalText } from '../../validation'
import { getToday } from '../budget/period'

const IsPastDate = () =>
    applyDecorators(
        IsDate(),
        ValidateBy(
            {
                name: 'isPastDate',
                validator: {
                    validate: (value) =>
                        typeof value === 'string' && value <= getToday(),
                },
            },
            { message: 'La date ne peut pas être dans le futur' }
        )
    )

// Poids en grammes
const IsWeight = () => {
    const message = 'Le poids doit être entre 0,01 et 50 kg'

    return applyDecorators(
        IsInt({ message }),
        Min(10, { message }),
        Max(50_000, { message })
    )
}

const IsPhotoId = () =>
    applyDecorators(
        IsOptional(),
        IsInt({ message: "La photo n'est pas valide" })
    )

export class ChatDto {
    @IsName()
    name: string

    @IsPastDate()
    birthDate: string

    @IsIn(['femelle', 'male'], { message: 'Choisis le sexe' })
    sex: 'femelle' | 'male'

    @IsBoolean({ message: 'Indique si le chat est stérilisé' })
    sterilized: boolean

    @IsOptionalText()
    breed: string | null = null

    @IsOptional()
    @IsWeight()
    idealWeight: number | null = null

    @IsOptionalText()
    chip: string | null = null

    @IsOptionalText()
    vet: string | null = null

    @IsPhotoId()
    photoId: number | null = null
}

export class PeseeDto {
    @IsPastDate()
    date: string

    @IsWeight()
    weight: number
}

export class SoinDto {
    @IsIn(['vaccin', 'vermifuge', 'antipuces', 'autre'], {
        message: 'Choisis un type',
    })
    kind: 'vaccin' | 'vermifuge' | 'antipuces' | 'autre'

    @IsName()
    name: string

    @IsDate()
    date: string

    // Vide pour un soin à faire une seule fois
    @IsOptional()
    @IsIn([1, 3, 6, 12], { message: "La fréquence n'est pas valide" })
    repeatMonths: number | null = null
}

export class SoinFaitDto {
    @IsPastDate()
    date: string
}

export class RendezVousDto {
    @IsName()
    reason: string

    @IsDate()
    date: string

    @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
        message: "L'heure n'est pas valide",
    })
    time: string

    @IsOptionalText()
    vet: string | null = null

    @IsOptionalText(200)
    address: string | null = null

    @IsOptionalText(500)
    notes: string | null = null
}

export class ProduitDto {
    @IsIn(['croquettes', 'patee', 'friandise'], {
        message: 'Choisis un type',
    })
    kind: 'croquettes' | 'patee' | 'friandise'

    @IsName()
    name: string

    @IsOptionalText()
    details: string | null = null

    @IsOptionalText(30)
    quantity: string | null = null

    @IsIn(['actuel', 'a-eviter'], { message: 'Choisis un statut' })
    status: 'actuel' | 'a-eviter'

    @IsPhotoId()
    photoId: number | null = null
}
