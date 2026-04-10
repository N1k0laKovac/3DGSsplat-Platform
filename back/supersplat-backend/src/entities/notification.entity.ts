import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column()
  user_id: number;

  // 通知类型: access_requested, access_approved, access_rejected, access_revoked, comment, like, system
  @Column()
  type: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  content: string | null;

  // 关联资源ID（如asset_id或request_id）
  @Column({ type: 'int', nullable: true })
  related_id: number | null;

  // 关联资源类型: asset, access_request, comment, user
  @Column({ type: 'varchar', length: 50, nullable: true })
  related_type: string | null;

  @Column({ default: false })
  is_read: boolean;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'sender_id' })
  sender: User;

  @Column({ type: 'int', nullable: true })
  sender_id: number | null;

  @CreateDateColumn()
  created_at: Date;
}
