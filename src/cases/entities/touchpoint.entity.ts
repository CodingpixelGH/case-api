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
import { TouchpointType } from '../enums/touchpoint-type.enum';

@Entity()
export class Touchpoint {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Case, (caseEntity) => caseEntity.touchpoints, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'case_id' })
  case: Case;

  @Column({
    type: 'enum',
    nullable: false,
    enum: TouchpointType,
  })
  type: TouchpointType;

  @Column({
    type: 'text',
    nullable: false,
    default: '',
  })
  summary: string;

  @CreateDateColumn()
  created_at: Date;

  @BeforeUpdate()
  preventUpdate() {
    throw new Error('Touchpoint records cannot be modified');
  }

  @BeforeRemove()
  preventRemove() {
    throw new Error('Touchpoint records cannot be deleted');
  }
}
