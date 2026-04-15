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
import { ExternalMappingEntity } from '../../../common/enums/external-mapping-entity.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
import { PosConnection } from './pos-connection.entity';

@Entity('external_mappings')
@Index(['bakeryId', 'connectionId', 'entityType', 'entityId'], { unique: true })
@Index(['bakeryId', 'connectionId', 'externalId'])
export class ExternalMapping {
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
  connectionId: string;

  @ManyToOne(() => PosConnection, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'connectionId' })
  connection: PosConnection;

  @Column({
    type: 'enum',
    enum: ExternalMappingEntity,
  })
  entityType: ExternalMappingEntity;

  @Column({ type: 'uuid' })
  entityId: string;

  @Column({ type: 'varchar', length: 160 })
  externalId: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
