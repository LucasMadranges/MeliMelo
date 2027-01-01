import { applyDecorators } from '@nestjs/common'
import { Transform } from 'class-transformer'
import {
    IsBoolean,
    IsInt,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    ValidateBy,
} from 'class-validator'
import type { PageContent } from './content'

// Un seul émoji, même composé (famille, drapeau…)
const isEmoji = new RegExp('^\\p{RGI_Emoji}$', 'v')

// Peut rester vide : la page s'affiche « Sans titre »
const IsTitle = () =>
    applyDecorators(
        Transform(({ value }: { value: unknown }) =>
            typeof value === 'string' ? value.trim() : value
        ),
        IsString({ message: "Le titre n'est pas valide" }),
        MaxLength(200, { message: 'Le titre est trop long' })
    )

const IsContent = () =>
    ValidateBy(
        {
            name: 'isContent',
            validator: {
                validate: (value: unknown) =>
                    typeof value === 'object' &&
                    value !== null &&
                    'type' in value &&
                    value.type === 'doc',
            },
        },
        { message: "Le contenu n'est pas valide" }
    )

const IsParent = () =>
    applyDecorators(
        IsOptional(),
        IsInt({ message: "La page n'est pas valide" })
    )

export class NewPageDto {
    @IsTitle()
    title: string

    @IsParent()
    parentId: number | null = null

    // Ignoré pour une sous-page, qui suit sa page
    @IsOptional()
    @IsBoolean()
    isPrivate: boolean = false

    @IsOptional()
    @IsContent()
    content?: PageContent
}

export class PageDto {
    @IsTitle()
    title: string

    @IsContent()
    content: PageContent

    // Version lue avant d'écrire
    @IsInt()
    version: number
}

export class IconeDto {
    @IsOptional()
    @IsString({ message: 'Choisis un émoji' })
    @MaxLength(30, { message: 'Choisis un seul émoji' })
    @Matches(isEmoji, { message: 'Choisis un seul émoji' })
    icon: string | null = null
}

export class PlaceDto {
    @IsParent()
    parentId: number | null = null

    @IsBoolean()
    isPrivate: boolean
}
