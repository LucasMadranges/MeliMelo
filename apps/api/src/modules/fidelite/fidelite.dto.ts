import {
    IsBoolean,
    IsIn,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator'
import { carteColor, carteFormat } from '../../database/schema'
import { IsName, IsOptionalText } from '../../validation'

export class CarteDto {
    @IsName()
    name: string

    // Gardé tel quel : un espace peut faire partie du code
    @IsString({ message: 'Le numéro est obligatoire' })
    @IsNotEmpty({ message: 'Le numéro est obligatoire' })
    @MaxLength(3000, { message: 'Le code est trop long' })
    code: string

    @IsIn(carteFormat.enumValues, { message: 'Choisis un type de code' })
    format: (typeof carteFormat.enumValues)[number]

    @IsIn(carteColor.enumValues, { message: 'Choisis une couleur' })
    color: (typeof carteColor.enumValues)[number]

    @IsOptional()
    @IsString({ message: "Le compte n'est pas valide" })
    ownerId: string | null = null

    @IsOptionalText(1000)
    notes: string | null = null
}

export class FavoriDto {
    @IsBoolean()
    favorite: boolean
}
