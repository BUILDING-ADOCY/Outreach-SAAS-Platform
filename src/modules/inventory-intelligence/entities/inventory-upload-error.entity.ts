import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InventoryUploadErrorSeverity } from '../../../common/enums/inventory-upload-error-severity.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { InventoryUploadRow } from './inventory-upload-row.entity';
import { InventoryUpload } from './inventory-upload.entity';

@Entity('inventory_upload_errors')
@Index(['uploadId', 'severity', 'createdAt'])
export class InventoryUploadError {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  uploadId: string;

  @ManyToOne(() => InventoryUpload, (upload) => upload.errors, {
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

  @ManyToOne(() => InventoryUploadRow, (uploadRow) => uploadRow.errors, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'uploadRowId' })
  uploadRow: InventoryUploadRow | null;

  @Column({ type: 'int', nullable: true })
  rowNumber: number | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  fieldName: string | null;

  @Column({
    type: 'enum',
    enum: InventoryUploadErrorSeverity,
  })
  severity: InventoryUploadErrorSeverity;

  @Column({ type: 'varchar', length: 120 })
  code: string;

  @Column({ type: 'varchar', length: 255 })
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  details: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;
}
