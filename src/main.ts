import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { RabbitMQ } from './common/constants';
import { AppModule } from './app.module';
import { TimeOutInterceptor } from './common/interceptors/timeout.interceptor';

async function bootstrap() {
  const app = await NestFactory.createMicroservice(AppModule, {
    transport: Transport.RMQ,
    options: {
      urls: [process.env.AMQP_URL],
      queue: RabbitMQ.EmailQueue,
    },
  });
  app.useGlobalInterceptors(new TimeOutInterceptor());
  await app.listen();
}
bootstrap();
