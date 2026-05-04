import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Registro persistente de cada intento de transferencia (auditoría moderna). */
@Entity('transferencias')
export class TransferenciaEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ length: 32 })
  cuentaSolicitada!: string;

  @Column({ length: 16 })
  tipo!: string;

  @Column({ type: 'real' })
  monto!: number;

  @Column({ length: 64 })
  resultadoBatch!: string;

  @Column({ type: 'real', nullable: true })
  saldoReportado!: number | null;
}
