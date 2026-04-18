import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { InventoryUploadRow } from './inventory-upload-row.entity';
import { InventoryUpload } from './inventory-upload.entity';

@Entity('inventory_upload_mappings')
@Index(['uploadId', 'mappingType'])
export class InventoryUploadMapping {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  uploadId: string;

  @ManyToOne(() => InventoryUpload, (upload) => upload.mappings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'uploadId' })
  upload: InventoryUpload;

  @Column('uuid')
  bakeryId: string;

  @ManyToOne(() => Bakery, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column('uuid', { nullable: true })
  uploadRowId: string | null;

  @ManyToOne(() => InventoryUploadRow, (uploadRow) => uploadRow.mappings, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'uploadRowId' })
  uploadRow: InventoryUploadRow | null;

  @Column({ type: 'varchar', length: 60 })
  mappingType: string;

  @Column({ type: 'varchar', length: 255 })
  sourceValue: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  resolvedEntityType: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  resolvedEntityId: string | null;

  @Column({ type: 'varchar', length: 80 })
  strategy: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 1 })
  confidence: number;

  @Column({ default: true })
  isApplied: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
