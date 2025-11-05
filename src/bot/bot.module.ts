import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import { BotUpdate } from './bot.update';
import { ProductsService } from './products.service';

// ⚙️ To‘g‘ri import
const LocalSession = require('telegraf-session-local');

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TelegrafModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const session = new LocalSession({ database: 'session_db.json' });
        return {
          token: configService.get<string>('BOT_TOKEN')!,
          middlewares: [session.middleware()],
        };
      },
    }),
  ],
  providers: [BotUpdate, ProductsService],
})
export class BotModule {}
