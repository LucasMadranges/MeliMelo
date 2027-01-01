import { applyDecorators } from '@nestjs/common'
import { Type } from 'class-transformer'
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsIn,
    IsInt,
    IsOptional,
    Matches,
    ValidateNested,
} from 'class-validator'
import { stockPlace } from '../../database/schema'
import { IsBetween, IsDate } from '../../validation'
import { IngredientDto } from '../recettes/recettes.dto'

const IsCode = () =>
    Matches(/^\d{8,14}$/, { message: "Le code-barres n'est pas valide" })

export const IsOptionalCode = () => applyDecorators(IsOptional(), IsCode())

export class CodeDto {
    @IsCode()
    code: string
}

export class StockDto extends IngredientDto {
    @IsIn(stockPlace.enumValues, { message: 'Choisis un endroit' })
    place: (typeof stockPlace.enumValues)[number]

    @IsOptional()
    @IsDate()
    expiresOn?: string | null

    @IsOptionalCode()
    code?: string | null
}

// Dans l'adresse : ?plat=1&personnes=2
export class PlatCuisineDto {
    @Type(() => Number)
    @IsInt({ message: 'Choisis un plat' })
    plat: number

    @Type(() => Number)
    @IsBetween(1, 50, 'Le nombre de personnes va de 1 à 50')
    personnes: number
}

export class UtiliseDto {
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(500)
    @ValidateNested({ each: true })
    @Type(() => IngredientDto)
    items: IngredientDto[]
}
