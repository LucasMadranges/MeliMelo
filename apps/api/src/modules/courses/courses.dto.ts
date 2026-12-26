import { Transform, Type } from 'class-transformer'
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsBoolean,
    IsIn,
    IsInt,
    ValidateNested,
} from 'class-validator'
import { rayon } from '../../database/schema'
import { IngredientDto } from '../recettes/recettes.dto'

const repasMessage = 'Choisis au moins un repas'

export class ArticleDto extends IngredientDto {
    @IsIn(rayon.enumValues, { message: 'Choisis un rayon' })
    rayon: (typeof rayon.enumValues)[number]
}

export class CocheDto {
    @IsBoolean()
    checked: boolean
}

// Dans l'adresse : ?repas=1,2,3
export class RepasChoisisDto {
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string'
            ? value.split(',').map((id) => (id ? Number(id) : NaN))
            : value
    )
    @IsArray({ message: repasMessage })
    @ArrayMinSize(1, { message: repasMessage })
    @ArrayMaxSize(200)
    @IsInt({ each: true, message: repasMessage })
    repas: number[]
}

export class PlatsPrevusDto {
    @IsArray({ message: repasMessage })
    @ArrayMinSize(1, { message: repasMessage })
    @ArrayMaxSize(200)
    @IsInt({ each: true, message: repasMessage })
    repas: number[]

    @IsArray()
    @ArrayMaxSize(500)
    @ValidateNested({ each: true })
    @Type(() => IngredientDto)
    articles: IngredientDto[]
}
