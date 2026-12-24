import { applyDecorators } from '@nestjs/common'
import { Transform } from 'class-transformer'
import {
    IsHexColor,
    IsIn,
    IsInt,
    IsISO8601,
    IsNotEmpty,
    IsOptional,
    IsString,
    Length,
    Matches,
    Max,
    MaxLength,
    Min,
    ValidateIf,
} from 'class-validator'

export type TransactionKind = 'depense' | 'revenu' | 'epargne'

const IsName = () =>
    applyDecorators(
        Transform(({ value }: { value: unknown }) =>
            typeof value === 'string' ? value.trim() : value
        ),
        IsString({ message: 'Le nom est obligatoire' }),
        IsNotEmpty({ message: 'Le nom est obligatoire' }),
        MaxLength(60, { message: 'Le nom est trop long' })
    )

const IsDay = () => {
    const message = 'Le jour doit être entre 1 et 31'

    return applyDecorators(
        IsInt({ message }),
        Min(1, { message }),
        Max(31, { message })
    )
}

// Montant en centimes
const IsAmount = () => {
    const message = 'Le montant doit être supérieur à 0'

    return applyDecorators(
        IsInt({ message }),
        Min(1, { message }),
        Max(1_000_000_000, { message: 'Le montant est trop élevé' })
    )
}

const IsDate = () => {
    const message = "La date n'est pas valide"

    return applyDecorators(
        Matches(/^\d{4}-\d{2}-\d{2}$/, { message }),
        IsISO8601({ strict: true }, { message })
    )
}

export class ParametresDto {
    @IsDay()
    monthStartDay: number
}

export class TypeDto {
    @IsName()
    name: string

    @IsHexColor({ message: "La couleur n'est pas valide" })
    @Length(7, 7, { message: "La couleur n'est pas valide" })
    color: string
}

export class RevenuDto {
    @IsName()
    name: string

    @IsAmount()
    amount: number

    @IsDay()
    day: number
}

export class ChargeFixeDto {
    @IsName()
    name: string

    @IsAmount()
    amount: number

    @IsInt({ message: 'Choisis un type' })
    typeId: number

    @IsDay()
    day: number

    // Vide pour une charge qui revient chaque mois
    @IsOptional()
    @IsInt({ message: "Le mois n'est pas valide" })
    @Min(1, { message: "Le mois n'est pas valide" })
    @Max(12, { message: "Le mois n'est pas valide" })
    month: number | null = null
}

export class EpargneDto {
    @IsName()
    name: string

    @IsOptional()
    @IsAmount()
    goal: number | null = null

    @IsAmount()
    amount: number

    @IsDay()
    day: number
}

export class PochetteDto {
    @IsName()
    name: string

    @IsAmount()
    amount: number

    @IsInt({ message: 'Choisis un type' })
    typeId: number
}

export class TransactionDto {
    @IsIn(['depense', 'revenu', 'epargne'], {
        message: "La sorte de transaction n'est pas valide",
    })
    kind: TransactionKind

    @IsName()
    name: string

    @IsAmount()
    amount: number

    @IsDate()
    date: string

    @ValidateIf(({ kind }: TransactionDto) => kind === 'depense')
    @IsInt({ message: 'Choisis un type' })
    typeId: number | null = null

    @ValidateIf(({ kind }: TransactionDto) => kind === 'epargne')
    @IsInt({ message: 'Choisis une épargne' })
    epargneId: number | null = null
}

export class MonthQuery {
    @IsOptional()
    @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
        message: "Le mois n'est pas valide",
    })
    mois?: string
}

export class SuiviQuery extends MonthQuery {
    @IsOptional()
    @IsDate()
    date?: string
}
