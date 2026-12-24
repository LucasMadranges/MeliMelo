import { Module, ValidationPipe } from '@nestjs/common'
import { APP_PIPE } from '@nestjs/core'
import { AuthModule } from '@thallesp/nestjs-better-auth'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { auth } from './modules/auth/auth'
import { BudgetModule } from './modules/budget/budget.module'
import { MeModule } from './modules/me/me.module'
import { WeatherModule } from './modules/weather/weather.module'

@Module({
    imports: [
        AuthModule.forRoot({ auth }),
        BudgetModule,
        MeModule,
        WeatherModule,
    ],
    controllers: [AppController],
    providers: [
        AppService,
        {
            provide: APP_PIPE,
            useValue: new ValidationPipe({ whitelist: true, transform: true }),
        },
    ],
})
export class AppModule {}
