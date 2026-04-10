import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from './user.entity';
import { Asset } from './asset.entity';

@Entity('download_history')
export class DownloadHistory {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'int', nullable: true })
  user_id: number | null;

  @ManyToOne(() => Asset, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'asset_id' })
  asset: Asset;

  @Column()
  asset_id: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  ip_address: string | null;

  @CreateDateColumn()
  downloaded_at: Date;
}
