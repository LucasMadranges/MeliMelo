import { Transform } from 'class-transformer'
import {
    IsBoolean,
    IsEmail,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
} from 'class-validator'
import { IsBetween, IsDate, IsName, IsOptionalText } from '../../validation'
import type { EvenementFields } from './calendrier.type'

const time = /^([01]\d|2[0-3]):[0-5]\d$/
const timeMessage = { message: "L'heure n'est pas valide" }

const trim = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value

export class IcloudDto {
    @Transform(trim)
    @IsEmail({}, { message: "L'identifiant Apple n'est pas valide" })
    appleId: string

    @Transform(trim)
    @IsString({ message: 'Le mot de passe est obligatoire' })
    @IsNotEmpty({ message: 'Le mot de passe est obligatoire' })
    @MaxLength(100, { message: 'Le mot de passe est trop long' })
    password: string
}

export class ReglagesDto {
    @IsInt({ each: true })
    shown: number[]

    @IsBoolean()
    anniversaires: boolean

    @IsBoolean()
    chats: boolean

    @IsBoolean()
    repas: boolean
}

export class PeriodeDto {
    @IsDate()
    from: string

    @IsDate()
    to: string
}

export class EvenementDto implements EvenementFields {
    @IsInt({ message: 'Choisis un calendrier' })
    calendrierId: number

    @Transform(trim)
    @IsString({ message: 'Le titre est obligatoire' })
    @IsNotEmpty({ message: 'Le titre est obligatoire' })
    @MaxLength(300, { message: 'Le titre est trop long' })
    title: string

    @IsDate()
    start: string

    @IsDate()
    end: string

    @IsOptional()
    @Matches(time, timeMessage)
    startTime: string | null = null

    @IsOptional()
    @Matches(time, timeMessage)
    endTime: string | null = null

    @IsOptionalText(500)
    place: string | null = null

    @IsOptionalText(10_000)
    notes: string | null = null

    // Jusqu'à quatre semaines avant
    @IsOptional()
    @IsBetween(-1440, 40_320, "L'alerte n'est pas valide")
    alert: number | null = null
}

export class EvenementLuDto {
    @IsString()
    url: string

    @IsString()
    etag: string
}

export class EvenementModifieDto extends EvenementDto {
    @IsString()
    url: string

    @IsString()
    etag: string
}

export class InvitationDto {
    @IsString({ message: 'Choisis une personne' })
    personneId: string

    @IsOptional()
    @Transform(trim)
    @IsEmail({}, { message: "L'e-mail n'est pas valide" })
    email: string | null = null
}

export class CalendrierDto {
    @IsName()
    name: string

    @Matches(/^#[\da-f]{6}$/i, { message: 'Choisis une couleur' })
    color: string

    // Vide : visible par soi seulement
    @IsOptional()
    @IsString({ message: 'Choisis une personne' })
    personneId: string | null = null

    @IsOptional()
    @Transform(trim)
    @IsEmail({}, { message: "L'e-mail n'est pas valide" })
    email: string | null = null
}
