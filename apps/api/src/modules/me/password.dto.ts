import { IsString, MaxLength, MinLength } from 'class-validator'

export class PasswordDto {
    @IsString({ message: 'Le mot de passe est obligatoire' })
    @MinLength(8, {
        message: 'Le mot de passe doit faire au moins 8 caractères',
    })
    @MaxLength(128, { message: 'Le mot de passe est trop long' })
    password: string
}
