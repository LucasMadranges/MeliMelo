import { applyDecorators } from '@nestjs/common'
import { Type } from 'class-transformer'
import {
    ArrayMaxSize,
    IsArray,
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Max,
    Min,
    ValidateNested,
} from 'class-validator'
import { IsName, IsPastDate } from '../../validation'

const IsBetween = (min: number, max: number, message: string) =>
    applyDecorators(
        IsInt({ message }),
        Min(min, { message }),
        Max(max, { message })
    )

export class ParametresFitnessDto {
    // En grammes
    @IsOptional()
    @IsBetween(20_000, 300_000, 'Le poids doit être entre 20 et 300 kg')
    weight: number | null = null

    @IsBetween(5, 300, 'Le repos doit être entre 5 et 300 secondes')
    rest: number
}

export class ExerciceDto {
    @IsName()
    name: string

    @IsIn(['jambes', 'bras', 'ventre', 'corps', 'souffle'], {
        message: 'Choisis une zone',
    })
    zone: 'jambes' | 'bras' | 'ventre' | 'corps' | 'souffle'

    @IsString({ message: 'Choisis un dessin' })
    drawing: string
}

export class ProgrammeExerciceDto {
    @IsInt({ message: 'Choisis un exercice' })
    exerciceId: number

    @IsIn(['repetitions', 'secondes'], {
        message: 'Choisis des répétitions ou des secondes',
    })
    unit: 'repetitions' | 'secondes'

    @IsBetween(1, 3600, "Le nombre doit être d'au moins 1")
    quantity: number
}

export class ProgrammeDto {
    @IsName()
    name: string

    @IsBetween(1, 20, 'Le nombre de tours doit être entre 1 et 20')
    rounds: number

    @IsArray()
    @ArrayMaxSize(50, { message: 'Le programme a trop d’exercices' })
    @ValidateNested({ each: true })
    @Type(() => ProgrammeExerciceDto)
    exercices: ProgrammeExerciceDto[]
}

export class ActiviteDto {
    @IsIn(['course', 'velo', 'renfo'], { message: 'Choisis une activité' })
    kind: 'course' | 'velo' | 'renfo'

    @IsName()
    name: string

    @IsPastDate()
    date: string

    // En secondes
    @IsBetween(1, 86_400, 'La durée doit être entre 1 minute et 24 heures')
    duration: number

    // En mètres
    @IsOptional()
    @IsBetween(1, 1_000_000, "La distance n'est pas valide")
    distance: number | null = null

    @IsOptional()
    @IsBetween(0, 20_000, 'Les calories ne sont pas valides')
    calories: number | null = null
}
