import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, ManyToMany, JoinTable, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';
import { Tag } from './tag.entity';

@Entity('assets')
export class Asset {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  filename: string;

  @Column()
  file_path: string;

  @Column({ nullable: true })
  thumbnail_path: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ default: true })
  is_public: boolean;

  @Column({ default: false })
  is_locked: boolean;

  @Column({ default: 0 })
  view_count: number;

  @Column({ default: 0 })
  like_count: number;

  @Column({ default: 0 })
  download_count: number;

  @Column({ nullable: true })
  file_size: number;

  @ManyToOne(() => User, { nullable: true, eager: true })
  @JoinColumn({ name: 'uploader_id' })
  uploader: User;

  @Column({ nullable: true })
  uploader_id: number;

  @ManyToMany(() => Tag, tag => tag.assets, { eager: true })
  @JoinTable({
    name: 'asset_tags',
    joinColumn: { name: 'asset_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tag_id', referencedColumnName: 'id' },
  })
  tags: Tag[];

  @CreateDateColumn()
  upload_time: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
