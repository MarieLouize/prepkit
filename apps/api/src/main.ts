import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { getConfig, loadEnv } from './config'
import { AllExceptionsFilter } from './common/http-exception.filter'
import { requestIdMiddleware } from './common/request-id.middleware'
import { requestLoggerMiddleware } from './common/request-logger.middleware'

async function bootstrap() {
  loadEnv()
  const config = getConfig()
  const app = await NestFactory.create(AppModule, { rawBody: true })
  const express = app.getHttpAdapter().getInstance() as { set?: (key: string, value: unknown) => void }
  express.set?.('trust proxy', 1)
  app.use(requestIdMiddleware)
  app.use(requestLoggerMiddleware)
  app.useGlobalFilters(new AllExceptionsFilter())
  app.setGlobalPrefix('v1')
  app.enableCors({
    origin: config.corsOrigins.length > 0 ? config.corsOrigins : true,
    credentials: true,
  })
  app.enableShutdownHooks()
  await app.listen(config.port)
}

void bootstrap()
