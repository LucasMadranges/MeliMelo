import { applyDecorators } from '@nestjs/common'
import { Transform, Type } from 'class-transformer'
import {
    ArrayMaxSize,
    IsArray,
    IsBoolean,
    IsIn,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
    ValidateNested,
} from 'class-validator'
import {
    ingredientUnit,
    platCategory,
    repasMoment,
} from '../../database/schema'
import { IsBetween, IsDate, IsName, IsPhotoId } from '../../validation'

const IsServings = () =>
    IsBetween(1, 50, 'Le nombre de personnes doit être entre 1 et 50')

const IsMinutes = () =>
    applyDecorators(
        IsOptional(),
        IsBetween(0, 2880, "Le temps n'est pas valide")
    )

const quantityMessage = "La quantité n'est pas valide"

export class IngredientDto {
    @IsName()
    name: string

    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 }, { message: quantityMessage })
    @Min(0.01, { message: quantityMessage })
    @Max(100_000, { message: quantityMessage })
    quantity: number | null = null

    @IsIn(ingredientUnit.enumValues, { message: 'Choisis une unité' })
    unit: (typeof ingredientUnit.enumValues)[number]
}

export class PlatDto {
    @IsName()
    name: string

    @IsIn(platCategory.enumValues, { message: 'Choisis une catégorie' })
    category: (typeof platCategory.enumValues)[number]

    @IsServings()
    servings: number

    @IsMinutes()
    prepMinutes: number | null = null

    @IsMinutes()
    cookMinutes: number | null = null

    @IsPhotoId()
    photoId: number | null = null

    @IsArray()
    @ArrayMaxSize(100, { message: 'Le plat a trop d’ingrédients' })
    @ValidateNested({ each: true })
    @Type(() => IngredientDto)
    ingredients: IngredientDto[]

    @Transform(({ value }: { value: unknown }) =>
        Array.isArray(value)
            ? value.map((etape: unknown) =>
                  typeof etape === 'string' ? etape.trim() : etape
              )
            : value
    )
    @IsArray()
    @ArrayMaxSize(50, { message: 'Le plat a trop d’étapes' })
    @IsString({ each: true, message: "L'étape n'est pas valide" })
    @IsNotEmpty({ each: true, message: "L'étape est vide" })
    @MaxLength(1000, { each: true, message: "L'étape est trop longue" })
    etapes: string[]
}

export class FavoriDto {
    @IsBoolean()
    favorite: boolean
}

export class RepasDto {
    @IsDate()
    date: string

    @IsIn(repasMoment.enumValues, { message: 'Choisis midi ou soir' })
    moment: (typeof repasMoment.enumValues)[number]

    @IsInt({ message: 'Choisis un plat' })
    platId: number

    @IsServings()
    servings: number
}

export class SemaineDto {
    // Premier jour de la semaine
    @IsDate()
    debut: string
}
