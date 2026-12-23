import { Injectable } from '@nestjs/common';
import { CryptoService } from '../crypto/crypto.service';
import { PrismaService } from '../prisma/prisma.service';
import type { EmrEntry, EmrProvider } from './emr-provider';

export const emrContext = (intakeId: string) => `emr:${intakeId}`;

/** Хранит записи в нашей базе, содержимое — зашифрованным. */
@Injectable()
export class MockEmrProvider implements EmrProvider {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  async write({ summary, ...entry }: EmrEntry): Promise<void> {
    await this.prisma.emrRecord.createMany({
      data: [{ ...entry, ...this.crypto.encrypt(summary, emrContext(entry.intakeId)) }],
      skipDuplicates: true,
    });
  }
}
