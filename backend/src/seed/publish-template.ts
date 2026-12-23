import type { PrismaClient, Specialty } from '../generated/prisma/client';
import { insertQuestions, withNewIds } from '../templates/form';
import { SEED_TEMPLATES } from './templates';

/** Публикует типовую анкету новой версией. Повторный запуск с тем же id ничего не меняет. */
export async function publishSeedTemplate(
  prisma: PrismaClient,
  specialty: Specialty,
  versionId: string,
): Promise<void> {
  const { titleRu, titleKk, questions } = SEED_TEMPLATES[specialty];
  await prisma.$transaction(async (tx) => {
    if (await tx.templateVersion.count({ where: { id: versionId } })) return;
    const template = await tx.template.upsert({
      where: { specialty },
      create: { specialty },
      update: {},
      include: { versions: { orderBy: { number: 'desc' }, take: 1 } },
    });
    await tx.templateVersion.create({
      data: {
        id: versionId,
        templateId: template.id,
        number: (template.versions[0]?.number ?? 0) + 1,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        titleRu,
        titleKk,
      },
    });
    await insertQuestions(tx, versionId, withNewIds(questions));
  });
}
