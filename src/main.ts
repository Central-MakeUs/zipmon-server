import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './common/config/app.config';
import { resolveCorsOptions } from './common/config/cors.config';
import { setupSwagger } from './common/config/swagger.config';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  try {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);

    app.enableCors(resolveCorsOptions());

    configureApp(app);

    setupSwagger(app);

    const port = process.env.PORT || 3000;
    await app.listen(port, '0.0.0.0');

    logger.log(`Application is running on: http://0.0.0.0:${port}`);
    logger.log(`Environment: ${process.env.NODE_ENV || 'local'}`);
  } catch (error) {
    logger.error('Failed to bootstrap the application');
    logger.error(error);
    process.exit(1);
  }
}

bootstrap().catch((error) => {
  console.error('Fatal error during bootstrap:', error);
  process.exit(1);
});
