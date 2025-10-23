import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { WooCommerceModule } from './woocommerce/woocommerce.module';
import { PlayersModule } from './players/players.module';
import { CartModule } from './cart/cart.module';
import { PaymentsModule } from './payments/payments.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: () => {
        const mongoUri = process.env.MONGO_URI;
        // console.log('Mongo URI from env:', mongoUri); // <--- works here test
        if (!mongoUri) {
          throw new Error('MONGO_URI environment variable is not set!!');
        }
        return {
          uri: mongoUri,
          connectionFactory: (connection) => {
            connection.on('connected', () => console.log('MongoDB connected'));
            connection.on('error', (err) =>
              console.error('MongoDB connection error:', err),
            );
            return connection;
          },
        };
      },
    }),
    WooCommerceModule,
    PlayersModule,
    CartModule,
    PaymentsModule,
  ],
})
export class AppModule {}
