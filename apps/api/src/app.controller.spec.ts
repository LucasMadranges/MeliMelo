import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { AppController } from './app.controller'
import { AppService } from './app.service'

describe('AppController', () => {
    it('reçoit son service par injection', async () => {
        const module = await Test.createTestingModule({
            controllers: [AppController],
            providers: [AppService],
        }).compile()

        expect(module.get(AppController).getHello()).toBe('Hello World!')
    })
})
