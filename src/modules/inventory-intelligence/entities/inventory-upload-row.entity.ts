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
import { InventoryUploadRowStatus } from '../../../common/enums/inventory-upload-row-status.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { Location } from '../../location/entities/location.entity';
import { ProductVariant } from '../../menu/entities/product-variant.entity';
import { Product } from '../../menu/entities/product.entity';
import { InventoryStagingTransaction } from './inventory-staging-transaction.entity';
import { InventoryUploadError } from './inventory-upload-error.entity';
import { InventoryUploadMapping } from './inventory-upload-mapping.entity';
import { InventoryUpload } from './inventory-upload.entity';

@Entity('inventory_upload_rows')
@Index(['uploadId', 'rowNumber'], { unique: true })
@Index(['bakeryId', 'status'])
export class InventoryUploadRow {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  uploadId: string;

  @ManyToOne(() => InventoryUpload, (upload) => upload.rows, {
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

  @Column({ type: 'int' })
  rowNumber: number;

  @Column({
    type: 'enum',
    enum: InventoryUploadRowStatus,
  })
  status: InventoryUploadRowStatus;

  @Column({ type: 'jsonb' })
  rawData: Record<string, unknown>;

  @Column({ type: 'jsonb', nullable: true })
  normalizedData: Record<string, unknown> | null;

  @Column('uuid', { nullable: true })
  resolvedProductId: string | null;

  @ManyToOne(() => Product, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'resolvedProductId' })
  resolvedProduct: Product | null;

  @Column('uuid', { nullable: true })
  resolvedProductVariantId: string | null;

  @ManyToOne(() => ProductVariant, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'resolvedProductVariantId' })
  resolvedProductVariant: ProductVariant | null;

  @Column('uuid', { nullable: true })
  resolvedLocationId: string | null;

  @ManyToOne(() => Location, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'resolvedLocationId' })
  resolvedLocation: Location | null;

  @Column('uuid', { nullable: true })
  resolvedTargetLocationId: string | null;

  @ManyToOne(() => Location, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'resolvedTargetLocationId' })
  resolvedTargetLocation: Location | null;

  @Column({ type: 'int', default: 0 })
  errorCount: number;

  @Column({ type: 'int', default: 0 })
  warningCount: number;

  @Column({ type: 'varchar', length: 64, nullable: true })
  fingerprint: string | null;

  @OneToMany(() => InventoryUploadError, (error) => error.uploadRow)
  errors: InventoryUploadError[];

  @OneToMany(() => InventoryUploadMapping, (mapping) => mapping.uploadRow)
  mappings: InventoryUploadMapping[];

  @OneToMany(
    () => InventoryStagingTransaction,
    (transaction) => transaction.uploadRow,
  )
  stagingTransactions: InventoryStagingTransaction[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
