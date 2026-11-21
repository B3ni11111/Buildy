import { Controller, Get, Post } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth-user.type.js';

/** The signed-in person's notifications (a payment reminder today), newest first. */
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async mine(@CurrentUser() user: AuthUser) {
    const me = await this.prisma.user.findUnique({ where: { cognitoSub: user.cognitoSub }, select: { id: true } });
    if (!me) return [];
    return this.prisma.notification.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, buildingId: true, kind: true, text: true, createdAt: true, readAt: true },
    });
  }

  @Post('read')
  async markRead(@CurrentUser() user: AuthUser) {
    const me = await this.prisma.user.findUnique({ where: { cognitoSub: user.cognitoSub }, select: { id: true } });
    if (me) await this.prisma.notification.updateMany({ where: { userId: me.id, readAt: null }, data: { readAt: new Date() } });
    return { ok: true };
  }
}
