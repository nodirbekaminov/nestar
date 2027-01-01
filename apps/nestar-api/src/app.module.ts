import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver } from '@nestjs/apollo';
import { AppResolver } from './app.resolver';
import { ComponentsModule } from './components/components.module';
import { DatabaseModule } from './database/database.module';
import { T } from './libs/types/common';
import { SocketModule } from './socket/socket.module';

@Module({
	imports: [
		ConfigModule.forRoot(), // .env ni olib keladi
		GraphQLModule.forRoot({
			driver: ApolloDriver,
			playground: true,
			uploads: false,
			autoSchemaFile: true,
			formatError: (error: T) => {
				// Nest HttpException tafsilotlari originalError da keladi, ValidationPipe da message array bo'ladi
				const message = error?.extensions?.originalError?.message || error?.message;
				const grapghQLFormattedError = {
					message: Array.isArray(message) ? message.join(', ') : message,
					extensions: {
						code: error?.extensions?.code, // extensions ichiga joylashtirmasa postmanda code ni qaytarmadi faqat messageni qaytardi
					},
				};
				console.log('GRAPHQL GLOBAL ERR:', grapghQLFormattedError);
				return grapghQLFormattedError;
			},
		}),
		ComponentsModule,
		DatabaseModule,
		SocketModule,
	],
	controllers: [AppController],
	providers: [AppService, AppResolver],
})
export class AppModule {}
