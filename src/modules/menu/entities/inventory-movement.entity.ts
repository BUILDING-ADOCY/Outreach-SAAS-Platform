import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InventoryMovementType } from '../../../common/enums/inventory-movement-type.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { Location } from '../../location/entities/location.entity';
import { ProductVariant } from './product-variant.entity';
import { Product } from './product.entity';

@Entity('inventory_movements')
@Index(['bakeryId', 'productId', 'createdAt'])
@Index(['bakeryId', 'productVariantId', 'createdAt'])
@Index(['locationId', 'createdAt'])
export class InventoryMovement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @Column({
    type: 'enum',
    enum: InventoryMovementType,
  })
  type: InventoryMovementType;

  @Column({ type: 'int' })
  quantityChange: number;

  @Column({ type: 'int' })
  quantityBefore: number;

  @Column({ type: 'int' })
  quantityAfter: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  unitCost: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  reason: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  reference: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  performedBy: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;
}
