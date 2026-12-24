import { Module } from '@nestjs/common'
import { AuthModule } from '@thallesp/nestjs-better-auth'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { auth } from './modules/auth/auth'
import { MeModule } from './modules/me/me.module'
import { WeatherModule } from './modules/weather/weather.module'

@Module({
    imports: [AuthModule.forRoot({ auth }), MeModule, WeatherModule],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}
