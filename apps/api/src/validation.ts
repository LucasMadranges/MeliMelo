import { applyDecorators } from '@nestjs/common'
import { Transform } from 'class-transformer'
import {
    IsInt,
    IsISO8601,
    IsNotEmpty,
    IsOptional,
    IsString,
    Matches,
    Max,
    MaxLength,
    Min,
    ValidateBy,
} from 'class-validator'
import { getToday } from './modules/budget/period'

const trim = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value

export const IsName = () =>
    applyDecorators(
        Transform(trim),
        IsString({ message: 'Le nom est obligatoire' }),
        IsNotEmpty({ message: 'Le nom est obligatoire' }),
        MaxLength(60, { message: 'Le nom est trop long' })
    )

export const IsBetween = (min: number, max: number, message: string) =>
    applyDecorators(
        IsInt({ message }),
        Min(min, { message }),
        Max(max, { message })
    )

export const IsDate = () => {
    const message = "La date n'est pas valide"

    return applyDecorators(
        Matches(/^\d{4}-\d{2}-\d{2}$/, { message }),
        IsISO8601({ strict: true }, { message })
    )
}

export const IsPastDate = () =>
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

export const IsPhotoId = () =>
    applyDecorators(
        IsOptional(),
        IsInt({ message: "La photo n'est pas valide" })
    )

// Un texte vide est enregistré comme absent
export const IsOptionalText = (maxLength = 60) =>
    applyDecorators(
        Transform((params) => trim(params) || null),
        IsOptional(),
        IsString({ message: "Le texte n'est pas valide" }),
        MaxLength(maxLength, { message: 'Le texte est trop long' })
    )
