import { Module } from '@nestjs/common';

import { DoctorActivityController } from './doctor-activity.controller.js';
import { DoctorActivityService } from './doctor-activity.service.js';

@Module({
  controllers: [DoctorActivityController],
  providers: [DoctorActivityService],
})
export class DoctorActivityModule {}
