import { applyDecorators } from '@nestjs/common'
import { Transform } from 'class-transformer'
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator'

const Trim = () =>
    Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim() : value
    )

const IsPersonName = (label: string) => {
    const message = `Le ${label} est obligatoire`

    return applyDecorators(
        Trim(),
        IsString({ message }),
        IsNotEmpty({ message }),
        MaxLength(60, { message: `Le ${label} est trop long` })
    )
}

export class InvitationDto {
    @IsPersonName('prénom')
    firstName: string

    @IsPersonName('nom')
    lastName: string

    @Trim()
    @IsEmail({}, { message: "Cet e-mail n'est pas valide" })
    email: string
}
