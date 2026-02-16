import { Auth } from '@/auths/entities/auth.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => Auth, (auth) => auth.user)
  auth: Auth;

  @Column({
    type: 'varchar',
    nullable: true,
    length: 90,
  })
  name: string;

  @Column({ type: 'varchar', unique: true, nullable: false })
  email: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
