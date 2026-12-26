import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  CreateDoctorActivityInputSchema,
  DoctorActivityPeriod,
  DoctorDesignation,
  GrantDoctorActivityAccessInputSchema,
  UpdateDoctorActivityInputSchema,
  type AuthPrincipal,
  type CreateDoctorActivityInput,
  type GrantDoctorActivityAccessInput,
  type UpdateDoctorActivityInput,
} from '@parshlo/types';

import { Audit } from '../../common/decorators/audit.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequireRoles } from '../../common/decorators/roles.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { THROTTLE_MUTATION } from '../../common/throttling/throttle.constants.js';

import { DoctorActivityService } from './doctor-activity.service.js';

@ApiTags('doctor-activity')
@ApiBearerAuth('AccessToken')
@RequireRoles('ADMIN', 'SALES_MANAGER', 'SUPER_ADMIN')
@Controller('admin/doctor-activity')
export class DoctorActivityController {
  constructor(private readonly service: DoctorActivityService) {}

  @Get('me')
  accessStatus(
    @CurrentUser() user: AuthPrincipal,
  ): ReturnType<DoctorActivityService['getAccessStatus']> {
    return this.service.getAccessStatus(user.userId);
  }

  @ApiQuery({ name: 'period', required: false, enum: ['month', 'year', 'all'] })
  @ApiQuery({ name: 'year', required: false })
  @ApiQuery({ name: 'month', required: false })
  @ApiQuery({ name: 'region', required: false })
  @ApiQuery({
    name: 'designation',
    required: false,
    enum: ['ORTHO', 'GYNAEC', 'GP', 'PHYSICIAN', 'OTHERS'],
  })
  @ApiQuery({ name: 'q', required: false })
  @Get()
  dashboard(
    @CurrentUser() user: AuthPrincipal,
    @Query('period') period?: string,
    @Query('year') yearRaw?: string,
    @Query('month') monthRaw?: string,
    @Query('region') region?: string,
    @Query('designation') designationRaw?: string,
    @Query('q') q?: string,
  ): ReturnType<DoctorActivityService['getDashboard']> {
    const parsedPeriod = period ? DoctorActivityPeriod.safeParse(period) : null;
    if (parsedPeriod && !parsedPeriod.success) {
      throw new BadRequestException({ code: 'INVALID_PERIOD', message: 'Invalid period filter.' });
    }

    const parsedDesignation = designationRaw ? DoctorDesignation.safeParse(designationRaw) : null;
    if (parsedDesignation && !parsedDesignation.success) {
      throw new BadRequestException({
        code: 'INVALID_DESIGNATION',
        message: 'Invalid designation filter.',
      });
    }

    let year: number | undefined;
    if (yearRaw) {
      const n = Number(yearRaw);
      if (!Number.isInteger(n) || n < 2000 || n > 2100) {
        throw new BadRequestException({ code: 'INVALID_YEAR', message: 'Invalid year.' });
      }
      year = n;
    }

    let month: number | undefined;
    if (monthRaw) {
      const n = Number(monthRaw);
      if (!Number.isInteger(n) || n < 1 || n > 12) {
        throw new BadRequestException({ code: 'INVALID_MONTH', message: 'Invalid month.' });
      }
      month = n;
    }

    return this.service.getDashboard(user.userId, {
      period: parsedPeriod?.data,
      year,
      month,
      region,
      designation: parsedDesignation?.data,
      q,
    });
  }

  @Post('access')
  @HttpCode(200)
  @Throttle(THROTTLE_MUTATION)
  @Audit({ action: 'doctor_activity.access_grant', resource: 'DoctorActivityAccess' })
  grantAccess(
    @CurrentUser() user: AuthPrincipal,
    @Body(new ZodValidationPipe(GrantDoctorActivityAccessInputSchema))
    body: GrantDoctorActivityAccessInput,
  ): ReturnType<DoctorActivityService['grantAccess']> {
    return this.service.grantAccess(user.userId, body.userId);
  }

  @Delete('access/:userId')
  @HttpCode(200)
  @Throttle(THROTTLE_MUTATION)
  @Audit({ action: 'doctor_activity.access_revoke', resource: 'DoctorActivityAccess' })
  revokeAccess(
    @CurrentUser() user: AuthPrincipal,
    @Param('userId') targetUserId: string,
  ): ReturnType<DoctorActivityService['revokeAccess']> {
    return this.service.revokeAccess(user.userId, targetUserId);
  }

  @Get(':id/history')
  history(
    @CurrentUser() user: AuthPrincipal,
    @Param('id') id: string,
  ): ReturnType<DoctorActivityService['getHistory']> {
    return this.service.getHistory(user.userId, id);
  }

  @Post()
  @HttpCode(201)
  @Throttle(THROTTLE_MUTATION)
  @Audit({ action: 'doctor_activity.create', resource: 'DoctorActivity' })
  create(
    @CurrentUser() user: AuthPrincipal,
    @Body(new ZodValidationPipe(CreateDoctorActivityInputSchema)) body: CreateDoctorActivityInput,
  ): ReturnType<DoctorActivityService['create']> {
    return this.service.create(user.userId, body);
  }

  @Patch(':id')
  @Throttle(THROTTLE_MUTATION)
  @Audit({ action: 'doctor_activity.update', resource: 'DoctorActivity' })
  update(
    @CurrentUser() user: AuthPrincipal,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateDoctorActivityInputSchema)) body: UpdateDoctorActivityInput,
  ): ReturnType<DoctorActivityService['update']> {
    return this.service.update(user.userId, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @Throttle(THROTTLE_MUTATION)
  @Audit({ action: 'doctor_activity.delete', resource: 'DoctorActivity' })
  async remove(@CurrentUser() user: AuthPrincipal, @Param('id') id: string): Promise<void> {
    await this.service.softDelete(user.userId, id);
  }
}
