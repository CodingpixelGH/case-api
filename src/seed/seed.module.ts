import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Case } from '@/cases/entities/case.entity';
import { Touchpoint } from '@/cases/entities/touchpoint.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Case, Touchpoint])],
  providers: [SeedService],
})
export class SeedModule {}
