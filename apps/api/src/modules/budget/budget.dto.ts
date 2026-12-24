import { applyDecorators } from '@nestjs/common'
import { Transform } from 'class-transformer'
import {
    IsHexColor,
    IsInt,
    IsNotEmpty,
    IsString,
    Length,
    Max,
    MaxLength,
    Min,
} from 'class-validator'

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
