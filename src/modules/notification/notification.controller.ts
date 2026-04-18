import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { NotificationSeverity } from '../../common/enums/notification-severity.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { NotificationService } from './notification.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @ApiOperation({
    summary: 'List in-app operational notifications',
  })
  @ApiQuery({
    name: 'severity',
    required: false,
    enum: NotificationSeverity,
  })
  @ApiOkResponse({ description: 'Notifications fetched successfully.' })
  @Get()
  async listNotifications(
    @CurrentBakery() bakeryId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryNotificationsDto,
  ) {
    return {
      message: 'Notifications fetched successfully',
      data: await this.notificationService.listNotifications({
        bakeryId,
        userId: user.id,
        roles: user.roles?.length ? user.roles : user.role ? [user.role] : [],
        severity: query.severity,
        unreadOnly: query.unreadOnly,
        limit: query.limit,
      }),
    };
  }

  @ApiOperation({
    summary: 'Mark a notification as read',
  })
  @ApiParam({
    name: 'id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Notification marked as read.' })
  @Patch(':id/read')
  async markRead(
    @CurrentBakery() bakeryId: string,
    @Param('id') notificationId: string,
  ) {
    return {
      message: 'Notification marked as read',
      data: await this.notificationService.markRead(bakeryId, notificationId),
    };
  }

  @ApiOperation({
    summary: 'Acknowledge a notification',
  })
  @ApiParam({
    name: 'id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Notification acknowledged successfully.' })
  @Patch(':id/acknowledge')
  async acknowledgeNotification(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') userId: string,
    @Param('id') notificationId: string,
  ) {
    return {
      message: 'Notification acknowledged successfully',
      data: await this.notificationService.acknowledgeNotification(
        bakeryId,
        notificationId,
        userId,
      ),
    };
  }

  @ApiOperation({
    summary: 'Resolve a notification',
  })
  @ApiParam({
    name: 'id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Notification resolved successfully.' })
  @Patch(':id/resolve')
  async resolveNotification(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') userId: string,
    @Param('id') notificationId: string,
  ) {
    return {
      message: 'Notification resolved successfully',
      data: await this.notificationService.resolveNotification(
        bakeryId,
        notificationId,
        userId,
      ),
    };
  }
}
