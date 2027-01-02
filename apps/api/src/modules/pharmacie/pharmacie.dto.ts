import { ArrayUnique, IsArray, IsIn, IsOptional } from 'class-validator'
import { medicamentUnit, medicamentUsage } from '../../database/schema'
import {
    IsBetween,
    IsDate,
    IsName,
    IsOptionalText,
    IsPhotoId,
} from '../../validation'
import { IsOptionalCode } from '../frigo/frigo.dto'

const MAX_QUANTITY = 9999
const quantityMessage = `La quantité va de 1 à ${MAX_QUANTITY}`

export class FicheDto {
    @IsName()
    name: string

    @IsIn(medicamentUnit.enumValues, { message: 'Choisis une unité' })
    unit: (typeof medicamentUnit.enumValues)[number]

    @IsArray()
    @ArrayUnique()
    @IsIn(medicamentUsage.enumValues, {
        each: true,
        message: 'Choisis à quoi il sert',
    })
    usages: (typeof medicamentUsage.enumValues)[number][]

    @IsOptional()
    @IsBetween(1, MAX_QUANTITY, `Le seuil va de 1 à ${MAX_QUANTITY}`)
    threshold: number | null = null

    @IsOptionalText(2000)
    notes: string | null = null

    @IsPhotoId()
    photoId: number | null = null
}

// La fiche, avec sa première boîte
export class MedicamentDto extends FicheDto {
    @IsOptional()
    @IsBetween(1, MAX_QUANTITY, quantityMessage)
    quantity: number | null = null

    @IsOptional()
    @IsDate()
    expiresOn: string | null = null

    @IsOptionalCode()
    code?: string | null
}

export class BoiteDto {
    @IsOptional()
    @IsBetween(1, MAX_QUANTITY, quantityMessage)
    quantity: number | null = null

    @IsOptional()
    @IsDate()
    expiresOn: string | null = null

    @IsOptionalCode()
    code?: string | null
}
