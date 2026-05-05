import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { mkdtemp, readFile, rm, mkdir, copyFile, chmod } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import request from 'supertest';
import { CierreModule } from '../src/cierre/cierre.module';
import { CuentasModule } from '../src/cuentas/cuentas.module';
import { DatabaseModule } from '../src/database/database.module';
import { HistorialModule } from '../src/historial/historial.module';
import { TransferModule } from '../src/transfer/transfer.module';

interface CuentaResponse {
  cuenta: string;
  nombre: string;
  saldo: number;
}

interface TransferResponse {
  status: string;
  saldoActualizado: number;
  mensaje: string;
}

interface HistorialResponse {
  fecha: string;
  cuentaSolicitada: string;
  tipo: string;
  monto: number;
  resultadoBatch: string;
  saldoReportado: number | null;
}

describe('Transfer (e2e)', () => {
  let app: INestApplication;
  let tempRoot: string;
  const originalBankCoreRoot = process.env.BANK_CORE_ROOT;
  const originalSqliteDbPath = process.env.SQLITE_DB_PATH;

  const repoRoot = join(__dirname, '..', '..');

  async function prepararRootTemporal(): Promise<string> {
    const root = await mkdtemp(join(tmpdir(), 'bank-core-e2e-'));
    const mainframe = join(root, 'mainframe');
    const scripts = join(root, 'scripts');
    const data = join(root, 'data');

    await mkdir(mainframe, { recursive: true });
    await mkdir(scripts, { recursive: true });
    await mkdir(data, { recursive: true });

    await copyFile(
      join(repoRoot, 'mainframe', 'BANKBATCH.cbl'),
      join(mainframe, 'BANKBATCH.cbl'),
    );
    await copyFile(
      join(repoRoot, 'mainframe', 'CUENTAS.DAT'),
      join(mainframe, 'CUENTAS.DAT'),
    );
    await copyFile(
      join(repoRoot, 'scripts', 'run-job.sh'),
      join(scripts, 'run-job.sh'),
    );
    await chmod(join(scripts, 'run-job.sh'), 0o755);

    return root;
  }

  function httpServer(): Parameters<typeof request>[0] {
    return app.getHttpServer() as Parameters<typeof request>[0];
  }

  beforeEach(async () => {
    tempRoot = await prepararRootTemporal();
    process.env.BANK_CORE_ROOT = tempRoot;
    process.env.SQLITE_DB_PATH = join(
      tempRoot,
      'data',
      'bank-core-test.sqlite',
    );

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        DatabaseModule,
        TransferModule,
        CuentasModule,
        HistorialModule,
        CierreModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    await rm(tempRoot, { recursive: true, force: true });
    if (originalBankCoreRoot === undefined) {
      delete process.env.BANK_CORE_ROOT;
    } else {
      process.env.BANK_CORE_ROOT = originalBankCoreRoot;
    }
    if (originalSqliteDbPath === undefined) {
      delete process.env.SQLITE_DB_PATH;
    } else {
      process.env.SQLITE_DB_PATH = originalSqliteDbPath;
    }
  });

  it('POST /transfer rechaza montos no positivos', () => {
    return request(httpServer())
      .post('/transfer')
      .send({ cuenta: '0012345678', tipo: 'DEBITO', monto: 0 })
      .expect(400);
  });

  it('POST /transfer rechaza tipo inválido', () => {
    return request(httpServer())
      .post('/transfer')
      .send({ cuenta: '0012345678', tipo: 'OTRO', monto: 10 })
      .expect(400);
  });

  it('POST /transfer rechaza cuenta vacía', () => {
    return request(httpServer())
      .post('/transfer')
      .send({ cuenta: '', tipo: 'DEBITO', monto: 10 })
      .expect(400);
  });

  it('GET /cuentas devuelve el maestro parseado', async () => {
    const res = await request(httpServer()).get('/cuentas').expect(200);
    const cuentas = res.body as unknown as CuentaResponse[];
    expect(Array.isArray(cuentas)).toBe(true);
    expect(cuentas.length).toBeGreaterThan(0);
    expect(typeof cuentas[0].cuenta).toBe('string');
    expect(typeof cuentas[0].nombre).toBe('string');
    expect(typeof cuentas[0].saldo).toBe('number');
  });

  it('GET /historial devuelve un arreglo', async () => {
    const res = await request(httpServer()).get('/historial').expect(200);
    const historial = res.body as unknown as HistorialResponse[];
    expect(Array.isArray(historial)).toBe(true);
  });

  it('POST /transfer actualiza TRANS.DAT, REPORTE.DAT, CUENTAS.DAT y bitácora', async () => {
    const res = await request(httpServer())
      .post('/transfer')
      .send({ cuenta: '0033445566', tipo: 'DEBITO', monto: 20.5 })
      .expect(201);

    const body = res.body as unknown as TransferResponse;
    expect(body.status).toBe('OK');
    expect(body.saldoActualizado).toBe(179);

    const mainframe = join(tempRoot, 'mainframe');
    await expect(readFile(join(mainframe, 'TRANS.DAT'), 'utf8')).resolves.toBe(
      '0033445566|DEBITO|20.50\n',
    );
    await expect(
      readFile(join(mainframe, 'REPORTE.DAT'), 'utf8'),
    ).resolves.toBe('0033445566|OK|179.00\n');

    const cuentasDat = await readFile(join(mainframe, 'CUENTAS.DAT'), 'utf8');
    expect(cuentasDat).toContain('0033445566|Ana Gomez|179.00');

    const historialRes = await request(httpServer())
      .get('/historial?limite=1')
      .expect(200);
    const historial = historialRes.body as unknown as HistorialResponse[];
    expect(historial).toHaveLength(1);
    expect(historial[0]).toMatchObject({
      cuentaSolicitada: '0033445566',
      tipo: 'DEBITO',
      monto: 20.5,
      resultadoBatch: 'OK',
      saldoReportado: 179,
    });

    const histFlat = await readFile(join(mainframe, 'HISTORIAL.DAT'), 'utf8');
    expect(histFlat).toContain('0033445566|DEBITO|20.50|OK|');
  });

  it('POST /transfer registra error batch sin mutar CUENTAS.DAT', async () => {
    const before = await readFile(
      join(tempRoot, 'mainframe', 'CUENTAS.DAT'),
      'utf8',
    );

    const res = await request(httpServer())
      .post('/transfer')
      .send({ cuenta: '0098765432', tipo: 'DEBITO', monto: 500 })
      .expect(201);

    const body = res.body as unknown as TransferResponse;
    expect(body.status).toBe('ERROR_INSUFICIENTE');
    expect(body.saldoActualizado).toBe(100.25);

    await expect(
      readFile(join(tempRoot, 'mainframe', 'CUENTAS.DAT'), 'utf8'),
    ).resolves.toBe(before);

    const historialRes = await request(httpServer())
      .get('/historial?limite=1')
      .expect(200);
    const historial = historialRes.body as unknown as HistorialResponse[];
    expect(historial[0]).toMatchObject({
      cuentaSolicitada: '0098765432',
      resultadoBatch: 'ERROR_INSUFICIENTE',
      saldoReportado: 100.25,
    });
  });

  it('POST /cierre escribe CIERRE_*.DAT con resumen y maestro', async () => {
    await request(httpServer())
      .post('/transfer')
      .send({ cuenta: '0011223344', tipo: 'CREDITO', monto: 10 })
      .expect(201);

    const fecha = new Date().toISOString().slice(0, 10);
    const res = await request(httpServer())
      .post('/cierre')
      .send({ fecha })
      .expect(201);

    const body = res.body as {
      movimientosDelPeriodo: number;
      archivoRelativo: string;
    };
    expect(body.movimientosDelPeriodo).toBeGreaterThanOrEqual(1);
    expect(body.archivoRelativo).toContain('CIERRE_');

    const compact = fecha.replace(/-/g, '');
    const cierrePath = join(tempRoot, 'mainframe', `CIERRE_${compact}.DAT`);
    const txt = await readFile(cierrePath, 'utf8');
    expect(txt).toContain('HEADER|CIERRE_DIARIO');
    expect(txt).toContain('MAESTRO_CUENTAS');
    expect(txt).toContain('MOVIMIENTOS_PERIODO');
    expect(txt).toContain('FOOTER|CIERRE_FIN');
  });
});
