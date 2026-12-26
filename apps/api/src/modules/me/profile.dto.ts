import { IsOptional, IsString } from 'class-validator'
import { IsPhotoId } from '../../validation'
import { InvitationDto } from '../comptes/compte.dto'
import { PasswordDto } from './password.dto'

// Prénom, nom et e-mail suivent les mêmes règles que pour une invitation
export class ProfileDto extends InvitationDto {
    @IsPhotoId()
    photoId: number | null = null

    // Demandé seulement pour changer d'e-mail
    @IsOptional()
    @IsString({ message: 'Le mot de passe actuel est obligatoire' })
    currentPassword?: string
}

export class NewPasswordDto extends PasswordDto {
    @IsString({ message: 'Le mot de passe actuel est obligatoire' })
    currentPassword: string
}
