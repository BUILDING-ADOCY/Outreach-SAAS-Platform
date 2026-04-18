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
import { Bakery } from '../../bakery/entities/bakery.entity';
import { Location } from '../../location/entities/location.entity';
import { ProductVariant } from '../../menu/entities/product-variant.entity';
import { Product } from '../../menu/entities/product.entity';
import { InventoryUpload } from './inventory-upload.entity';

@Entity('stock_batches')
@Index(['bakeryId', 'locationId', 'productId', 'createdAt'])
@Index(['locationId', 'productVariantId', 'expiresAt'])
export class StockBatch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  bakeryId: string;

  @ManyToOne(() => Bakery, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bakeryId' })
  bakery: Bakery;

  @Column('uuid')
  locationId: string;

  @ManyToOne(() => Location, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'locationId' })
  location: Location;

  @Column('uuid')
  productId: string;

  @ManyToOne(() => Product, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column('uuid', { nullable: true })
  productVariantId: string | null;

  @ManyToOne(() => ProductVariant, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'productVariantId' })
  productVariant: ProductVariant | null;

  @Column({ type: 'varchar', length: 120 })
  batchCode: string;

  @Column({ type: 'int', default: 0 })
  quantityOnHand: number;

  @Column({ type: 'int', default: 0 })
  quantityReserved: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  unitCost: number | null;

  @Column({ type: 'timestamptz', nullable: true })
  manufacturedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  receivedAt: Date;

  @Column('uuid', { nullable: true })
  sourceUploadId: string | null;

  @ManyToOne(() => InventoryUpload, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'sourceUploadId' })
  sourceUpload: InventoryUpload | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
