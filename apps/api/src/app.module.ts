import { Module, ValidationPipe } from '@nestjs/common'
import { APP_GUARD, APP_PIPE } from '@nestjs/core'
import { AuthGuard, AuthModule } from '@thallesp/nestjs-better-auth'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { AnimauxModule } from './modules/animaux/animaux.module'
import { AnniversairesModule } from './modules/anniversaires/anniversaires.module'
import { auth } from './modules/auth/auth'
import { InvitationGuard } from './modules/auth/invitation.guard'
import { BudgetModule } from './modules/budget/budget.module'
import { CalendrierModule } from './modules/calendrier/calendrier.module'
import { ComptesModule } from './modules/comptes/comptes.module'
import { CoursesModule } from './modules/courses/courses.module'
import { FideliteModule } from './modules/fidelite/fidelite.module'
import { FitnessModule } from './modules/fitness/fitness.module'
import { FrigoModule } from './modules/frigo/frigo.module'
import { MeModule } from './modules/me/me.module'
import { NotesModule } from './modules/notes/notes.module'
import { PharmacieModule } from './modules/pharmacie/pharmacie.module'
import { RecettesModule } from './modules/recettes/recettes.module'
import { WeatherModule } from './modules/weather/weather.module'

@Module({
    imports: [
        AuthModule.forRoot({
            auth,
            disableGlobalAuthGuard: true,
            // Une longue note dépasse la limite habituelle de 100 ko
            bodyParser: { json: { limit: '1mb' } },
        }),
        AnimauxModule,
        AnniversairesModule,
        BudgetModule,
        CalendrierModule,
        ComptesModule,
        CoursesModule,
        FideliteModule,
        FitnessModule,
        FrigoModule,
        MeModule,
        NotesModule,
        PharmacieModule,
        RecettesModule,
        WeatherModule,
    ],
    controllers: [AppController],
    providers: [
        AppService,
        // Dans cet ordre : la connexion, puis le mot de passe temporaire
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: InvitationGuard },
        {
            provide: APP_PIPE,
            useValue: new ValidationPipe({ whitelist: true, transform: true }),
        },
    ],
})
export class AppModule {}
