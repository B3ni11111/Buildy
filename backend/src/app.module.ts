import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { UsersModule } from './users/users.module.js';
import { BuildingsModule } from './buildings/buildings.module.js';
import { IssuesModule } from './issues/issues.module.js';
import { AdminModule } from './admin/admin.module.js';
import { DocsModule } from './docs/docs.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { DevModule } from './dev/dev.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { CognitoAuthGuard } from './auth/cognito-auth.guard.js';

@Module({
  imports: [PrismaModule, UsersModule, BuildingsModule, IssuesModule, DocsModule, PaymentsModule, NotificationsModule, AdminModule, DevModule],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: CognitoAuthGuard }],
})
export class AppModule {}
