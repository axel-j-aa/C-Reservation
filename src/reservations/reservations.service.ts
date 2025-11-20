import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../common/db.service';
import { CreateReservationDto, ReservationStatus } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';

type EnumStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

function normalizeStatus(s?: string): EnumStatus {
  const v = (s || 'PENDING').toUpperCase().trim();
  return (['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'] as const).includes(v as any)
    ? (v as EnumStatus)
    : 'PENDING';
}

@Injectable()
export class ReservationsService {
  constructor(private db: DbService) {}

  async create(dto: CreateReservationDto) {
    const status = normalizeStatus(dto.status as any);

    const res = await this.db.query(
      `
      INSERT INTO reservations
        (route_id, driver_id, passenger_id, seats, price, status, pickup_at, notes, code)
      VALUES
        ($1, $2, $3, $4, $5, $6::reservation_status, $7, $8, $9)
      RETURNING *;
      `,
      [
        dto.routeId,
        dto.driverId,
        dto.passengerId,
        dto.seats,
        dto.price,
        status, // <- $6::reservation_status
        dto.pickupAt ? new Date(dto.pickupAt) : null,
        dto.notes ?? null,
        (dto as any).code ?? null,
      ],
    );

    return res.rows[0];
  }

  async findAll(query: any) {
    const {
      status,
      routeId,
      driverId,
      passengerId,
      from,
      to,
      page = 1,
      pageSize = 20,
    } = query;

    const where: string[] = ['deleted_at IS NULL'];
    const params: any[] = [];
    let idx = 1;

    if (status) {
      where.push(`status = $${idx++}::reservation_status`);
      params.push(normalizeStatus(String(status)));
    }
    if (routeId) {
      where.push(`route_id = $${idx++}`);
      params.push(routeId);
    }
    if (driverId) {
      where.push(`driver_id = $${idx++}`);
      params.push(driverId);
    }
    if (passengerId) {
      where.push(`passenger_id = $${idx++}`);
      params.push(passengerId);
    }
    if (from) {
      where.push(`created_at >= $${idx++}`);
      params.push(new Date(from));
    }
    if (to) {
      where.push(`created_at <= $${idx++}`);
      params.push(new Date(to));
    }

    const wsql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const pageNum = Math.max(1, parseInt(page, 10));
    const sizeNum = Math.max(1, Math.min(100, parseInt(pageSize, 10)));
    const offset = (pageNum - 1) * sizeNum;

    const list = await this.db.query(
      `
      SELECT * FROM reservations
      ${wsql}
      ORDER BY created_at DESC
      LIMIT ${sizeNum} OFFSET ${offset};
      `,
      params,
    );

    const count = await this.db.query(
      `
      SELECT COUNT(*)::int AS total
      FROM reservations
      ${wsql};
      `,
      params,
    );

    return { data: list.rows, page: pageNum, pageSize: sizeNum, total: count.rows[0].total };
  }

  async findOne(id: string) {
    const res = await this.db.query(
      `SELECT * FROM reservations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (!res.rows[0]) throw new NotFoundException('Reservation not found');
    return res.rows[0];
  }

  async update(id: string, dto: UpdateReservationDto) {
    const sets: string[] = [];
    const params: any[] = [];
    let i = 1;

    // Mapea campos permitidos
    const map: Record<string, any> = {
      route_id: (dto as any).routeId,
      driver_id: (dto as any).driverId,
      passenger_id: (dto as any).passengerId,
      seats: dto.seats,
      price: dto.price,
      // status se castea a enum abajo
      pickup_at: dto.pickupAt ? new Date(dto.pickupAt) : undefined,
      notes: dto.notes,
      code: (dto as any).code,
    };

    for (const [k, v] of Object.entries(map)) {
      if (v !== undefined) {
        sets.push(`${k} = $${i++}`);
        params.push(v);
      }
    }

    // status (si viene) con cast al enum
    if (dto.status !== undefined) {
      sets.push(`status = $${i}::reservation_status`);
      params.push(normalizeStatus(dto.status as any));
      i++;
    }

    if (!sets.length) return this.findOne(id);
    params.push(id);

    const res = await this.db.query(
      `
      UPDATE reservations
      SET ${sets.join(', ')}
      WHERE id = $${i} AND deleted_at IS NULL
      RETURNING *;
      `,
      params,
    );

    if (!res.rows[0]) throw new NotFoundException('Reservation not found');
    return res.rows[0];
  }

  async updateStatus(id: string, status: ReservationStatus) {
    const s = normalizeStatus(status as any);

    const res = await this.db.query(
      `
      UPDATE reservations
      SET status = $1::reservation_status
      WHERE id = $2 AND deleted_at IS NULL
      RETURNING *;
      `,
      [s, id],
    );

    if (!res.rows[0]) throw new NotFoundException('Reservation not found');
    return res.rows[0];
  }

  async softDelete(id: string) {
    const res = await this.db.query(
      `
      UPDATE reservations
      SET deleted_at = now()
      WHERE id = $1 AND deleted_at IS NULL
      RETURNING *;
      `,
      [id],
    );
    if (!res.rows[0]) throw new NotFoundException('Reservation not found');
    return { ok: true, id };
  }

// reservations.service.ts - AGREGA ESTO
async completeReservation(id: string, code: string) {
  // 1. Verificar que la reserva existe y obtener datos
  const reserva = await this.findOne(id);
  
  // 2. Validar el código
  if (reserva.code !== code) {
    throw new BadRequestException('Código incorrecto');
  }

  // 3. Cambiar estado a COMPLETED
  const res = await this.db.query(
    `
    UPDATE reservations 
    SET status = 'COMPLETED'::reservation_status
    WHERE id = $1 AND deleted_at IS NULL
    RETURNING *;
    `,
    [id]
  );

  if (!res.rows[0]) {
    throw new NotFoundException('Reservation not found');
  }

  // 4. Retornar la reserva actualizada
  return res.rows[0];
}

}
