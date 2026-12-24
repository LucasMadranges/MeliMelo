import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Put,
    Query,
} from '@nestjs/common'
import { UserId } from '../auth/user-id.decorator'
import { MonthQuery, TransactionDto } from './budget.dto'
import { TransactionsService } from './transactions.service'

@Controller('budget/transactions')
export class TransactionsController {
    constructor(private readonly transactionsService: TransactionsService) {}

    @Get()
    list(@UserId() userId: string, @Query() { mois }: MonthQuery) {
        return this.transactionsService.list(userId, mois)
    }

    @Post()
    create(@UserId() userId: string, @Body() transaction: TransactionDto) {
        return this.transactionsService.create(userId, transaction)
    }

    @Put(':id')
    update(
        @UserId() userId: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() transaction: TransactionDto
    ) {
        return this.transactionsService.update(userId, id, transaction)
    }

    @Delete(':id')
    remove(@UserId() userId: string, @Param('id', ParseIntPipe) id: number) {
        return this.transactionsService.remove(userId, id)
    }
}
