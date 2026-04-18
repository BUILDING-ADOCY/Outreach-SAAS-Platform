import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { InventoryMovementType } from '../../../common/enums/inventory-movement-type.enum';
import { InventoryStagingTransactionStatus } from '../../../common/enums/inventory-staging-transaction-status.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { Location } from '../../location/entities/location.entity';
import { InventoryMovement } from '../../menu/entities/inventory-movement.entity';
import { ProductVariant } from '../../menu/entities/product-variant.entity';
import { Product } from '../../menu/entities/product.entity';
import { InventoryUploadRow } from './inventory-upload-row.entity';
import { InventoryUpload } from './inventory-upload.entity';

@Entity('inventory_staging_transactions')
@Index(['uploadId', 'status'])
@Index(['bakeryId', 'locationId'])
export class InventoryStagingTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  uploadId: string;

  @ManyToOne(() => InventoryUpload, (upload) => upload.stagingTransactions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'uploadId' })
  upload: InventoryUpload;

  @Column('uuid')
  uploadRowId: string;

  @ManyToOne(() => InventoryUploadRow, (uploadRow) => uploadRow.stagingTransactions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'uploadRowId' })
  uploadRow: InventoryUploadRow;

  @Column('uuid')
  bakeryId: string;

  @ManyToOne(() => Bakery, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column('uuid', { nullable: true })
  locationId: string | null;

  @ManyToOne(() => Location, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'locationId' })
  location: Location | null;

  @Column('uuid', { nullable: true })
  targetLocationId: string | null;

  @ManyToOne(() => Location, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'targetLocationId' })
  targetLocation: Location | null;

  @Column('uuid', { nullable: true })
  productId: string | null;

  @ManyToOne(() => Product, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'productId' })
  product: Product | null;

  @Column('uuid', { nullable: true })
  productVariantId: string | null;

  @ManyToOne(() => ProductVariant, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'productVariantId' })
  productVariant: ProductVariant | null;

  @Column({
    type: 'enum',
    enum: InventoryMovementType,
    nullable: true,
  })
  movementType: InventoryMovementType | null;

  @Column({ type: 'int', nullable: true })
  quantityChange: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  unitCost: number | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  batchCode: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  manufacturedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  reference: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  reason: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @Column({
    type: 'enum',
    enum: InventoryStagingTransactionStatus,
    default: InventoryStagingTransactionStatus.PENDING,
  })
  status: InventoryStagingTransactionStatus;

  @Column('uuid', { nullable: true })
  committedMovementId: string | null;

  @ManyToOne(() => InventoryMovement, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'committedMovementId' })
  committedMovement: InventoryMovement | null;

  @Column({ type: 'timestamptz', nullable: true })
  committedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  failedAt: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  failureReason: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
