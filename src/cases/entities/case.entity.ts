import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TargetType } from '../enums/target-type.enum';
import { CaseStatus } from '../enums/case-status.enum';
import { Priority } from '../enums/priority.enum';
import { Touchpoint } from './touchpoint.entity';
import { AuditEvent } from './audit.entity';

@Entity()
export class Case {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'varchar',
    nullable: false,
    length: 255,
  })
  resident_name: string;

  @Column({
    type: 'varchar',
    nullable: false,
    length: 255,
    default: '',
  })
  source_facility: string;

  @Column({
    type: 'enum',
    nullable: true,
    enum: TargetType,
  })
  target_type: TargetType;

  @Column({
    type: 'varchar',
    nullable: false,
    length: 255,
    default: '',
  })
  target_name: string;

  @Column({
    type: 'enum',
    nullable: false,
    enum: CaseStatus,
    default: CaseStatus.NEW,
  })
  status: CaseStatus;

  @Column({
    type: 'enum',
    nullable: false,
    enum: Priority,
    default: Priority.LOW,
  })
  priority: Priority;

  @OneToMany(() => Touchpoint, (touchpoint) => touchpoint.case)
  touchpoints: Touchpoint[];

  @OneToMany(() => AuditEvent, (audit) => audit.case)
  audits: AuditEvent[];

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  closed_at: Date;

  @Column({
    type: 'text',
    nullable: false,
    default: '',
  })
  notes: string;
}
