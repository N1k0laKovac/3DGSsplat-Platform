import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Unique } from 'typeorm';
import { User } from './user.entity';
import { Asset } from './asset.entity';

@Entity('access_requests')
@Unique(['requester_id', 'asset_id'])
export class AccessRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @Column()
  requester_id: number;

  @ManyToOne(() => Asset, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'asset_id' })
  asset: Asset;

  @Column()
  asset_id: number;

  @Column({ default: 'pending' })
  status: string;  // 'pending' | 'approved' | 'rejected'

  @Column({ nullable: true, type: 'text' })
  message: string | null;  // 申请理由

  @Column({ nullable: true, type: 'text' })
  reply: string | null;  // 发布者回复

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'reviewer_id' })
  reviewer: User;

  @Column({ nullable: true })
  reviewer_id: number | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
