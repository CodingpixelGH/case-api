import {
  BeforeRemove,
  BeforeUpdate,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Case } from './case.entity';
import { AuditEventType } from '../enums/audit-event-type.enum';

@Entity()
export class AuditEvent {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Case, (caseEntity) => caseEntity.audits, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'case_id' })
  case: Case;

  @Column({
    type: 'enum',
    nullable: false,
    enum: AuditEventType,
  })
  event_type: AuditEventType;

  @Column({
    type: 'jsonb',
    nullable: false,
    default: {},
  })
  meta_data: JSON;

  @CreateDateColumn()
  created_at: Date;

  @BeforeUpdate()
  preventUpdate() {
    throw new Error('Audit records cannot be modified');
  }

  @BeforeRemove()
  preventRemove() {
    throw new Error('Audit records cannot be deleted');
  }
}
