import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { InventoryUploadStatus } from '../../../common/enums/inventory-upload-status.enum';
import { InventoryUploadType } from '../../../common/enums/inventory-upload-type.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { InventoryStagingTransaction } from './inventory-staging-transaction.entity';
import { InventoryUploadError } from './inventory-upload-error.entity';
import { InventoryUploadFile } from './inventory-upload-file.entity';
import { InventoryUploadMapping } from './inventory-upload-mapping.entity';
import { InventoryUploadRow } from './inventory-upload-row.entity';

@Entity('inventory_uploads')
@Index(['bakeryId', 'status', 'createdAt'])
export class InventoryUpload {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  bakeryId: string;

  @ManyToOne(() => Bakery, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column({ type: 'varchar', length: 120, nullable: true })
  uploadedBy: string | null;

  @Column({
    type: 'enum',
    enum: InventoryUploadType,
    nullable: true,
  })
  uploadType: InventoryUploadType | null;

  @Column({
    type: 'enum',
    enum: InventoryUploadStatus,
    default: InventoryUploadStatus.UPLOADED,
  })
  status: InventoryUploadStatus;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @Column({ type: 'jsonb', nullable: true })
  parsingSummary: Record<string, unknown> | null;

  @Column({ type: 'int', default: 0 })
  totalRows: number;

  @Column({ type: 'int', default: 0 })
  validRows: number;

  @Column({ type: 'int', default: 0 })
  invalidRows: number;

  @Column({ type: 'int', default: 0 })
  warningRows: number;

  @Column({ type: 'int', default: 0 })
  committedRows: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  lastError: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  committedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  failedAt: Date | null;

  @OneToMany(() => InventoryUploadFile, (file) => file.upload)
  files: InventoryUploadFile[];

  @OneToMany(() => InventoryUploadRow, (row) => row.upload)
  rows: InventoryUploadRow[];

  @OneToMany(() => InventoryUploadError, (error) => error.upload)
  errors: InventoryUploadError[];

  @OneToMany(() => InventoryUploadMapping, (mapping) => mapping.upload)
  mappings: InventoryUploadMapping[];

  @OneToMany(
    () => InventoryStagingTransaction,
    (transaction) => transaction.upload,
  )
  stagingTransactions: InventoryStagingTransaction[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
