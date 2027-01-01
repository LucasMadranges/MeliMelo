import { Transform } from 'class-transformer'
import {
    IsBoolean,
    IsIn,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator'
import { personneGroupe } from '../../database/schema'
import { IsBetween, IsName, IsOptionalText, IsPhotoId } from '../../validation'

export class PersonneDto {
    @IsName()
    name: string

    @IsBetween(1, 31, 'Choisis un jour')
    day: number

    @IsBetween(1, 12, 'Choisis un mois')
    month: number

    @IsOptional()
    @IsBetween(1900, 2200, "L'année n'est pas valide")
    year: number | null = null

    @IsIn(personneGroupe.enumValues, { message: 'Choisis un groupe' })
    groupe: (typeof personneGroupe.enumValues)[number]

    @IsOptional()
    @IsString({ message: "Le compte n'est pas valide" })
    userId: string | null = null

    @IsOptionalText(1000)
    notes: string | null = null

    @IsPhotoId()
    photoId: number | null = null
}

export class IdeeDto {
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim() : value
    )
    @IsString({ message: "L'idée est obligatoire" })
    @IsNotEmpty({ message: "L'idée est obligatoire" })
    @MaxLength(120, { message: "L'idée est trop longue" })
    text: string

    @IsOptionalText(500)
    details: string | null = null
}

export class AchatDto {
    @IsBoolean()
    bought: boolean
}
