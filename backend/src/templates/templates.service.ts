import { templateProblems } from '@anamio/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { type AuditAction, type AuditActor, AuditService } from '../audit/audit.service';
import { Prisma, Specialty } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { insertQuestions, QUESTIONS_INCLUDE, toFormQuestion, withNewIds } from './form';
import type {
  SaveDraftDto,
  TemplateDto,
  TemplateVersionDto,
  VersionInfoDto,
} from './templates.dto';

const INFO_INCLUDE = {
  _count: { select: { questions: true } },
} satisfies Prisma.TemplateVersionInclude;

const toInfo = ({
  _count,
  ...version
}: Prisma.TemplateVersionGetPayload<{ include: typeof INFO_INCLUDE }>): VersionInfoDto => ({
  id: version.id,
  number: version.number,
  titleRu: version.titleRu,
  titleKk: version.titleKk,
  questionCount: _count.questions,
  publishedAt: version.publishedAt,
  updatedAt: version.updatedAt,
});

/** Конструктор: черновик → публикация. Опубликованная версия не меняется. */
@Injectable()
export class TemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<TemplateDto[]> {
    const versions = await this.prisma.templateVersion.findMany({
      orderBy: { number: 'desc' },
      include: { ...INFO_INCLUDE, template: true },
    });
    return Object.values(Specialty).map((specialty) => {
      const latest = (status: 'DRAFT' | 'PUBLISHED') => {
        const found = versions.find(
          (version) => version.status === status && version.template.specialty === specialty,
        );
        return found ? toInfo(found) : null;
      };
      return { specialty, published: latest('PUBLISHED'), draft: latest('DRAFT') };
    });
  }

  async get(id: string, tx: Prisma.TransactionClient = this.prisma): Promise<TemplateVersionDto> {
    const version = await tx.templateVersion.findUnique({
      where: { id },
      include: { template: true, questions: QUESTIONS_INCLUDE },
    });
    if (!version) throw new NotFoundException('Версия не найдена');
    return {
      id: version.id,
      specialty: version.template.specialty,
      number: version.number,
      status: version.status,
      titleRu: version.titleRu,
      titleKk: version.titleKk,
      updatedAt: version.updatedAt,
      questions: version.questions.map(toFormQuestion),
    };
  }

  /** @param empty начать с нуля, а не с копии опубликованной версии */
  async createDraft(
    specialty: Specialty,
    empty: boolean,
    actor: AuditActor,
  ): Promise<TemplateVersionDto> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const template = await tx.template.upsert({
          where: { specialty },
          create: { specialty },
          update: {},
          include: { versions: { orderBy: { number: 'desc' } } },
        });
        const source = empty
          ? undefined
          : template.versions.find(({ status }) => status === 'PUBLISHED');
        const { id } = await tx.templateVersion.create({
          data: {
            templateId: template.id,
            number: (template.versions[0]?.number ?? 0) + 1,
            titleRu: source?.titleRu ?? '',
            titleKk: source?.titleKk ?? '',
          },
        });
        if (source) {
          await insertQuestions(tx, id, withNewIds((await this.get(source.id, tx)).questions));
        }
        await this.record('template.draft_created', actor, id, tx);
        return this.get(id, tx);
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Черновик уже есть');
      throw error;
    }
  }

  /** Сохраняет черновик целиком. Незаконченный черновик — это нормально. */
  async saveDraft(id: string, input: SaveDraftDto, actor: AuditActor): Promise<TemplateVersionDto> {
    const { questions, titleRu, titleKk, updatedAt } = input;
    const ids = new Set(questions.map((question) => question.id));
    const known = questions.every(({ conditions }) =>
      conditions.every((condition) => ids.has(condition.sourceQuestionId)),
    );
    if (ids.size !== questions.length || !known) {
      throw new BadRequestException('Повторяется id вопроса или условие ссылается на чужой вопрос');
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.changeDraft(id, updatedAt, { titleRu, titleKk }, tx);
        await tx.question.deleteMany({ where: { versionId: id } });
        await insertQuestions(tx, id, questions);
        await this.record('template.draft_saved', actor, id, tx);
        return this.get(id, tx);
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('id вопроса занят другой версией');
      throw error;
    }
  }

  async publish(id: string, updatedAt: string, actor: AuditActor): Promise<TemplateVersionDto> {
    return this.prisma.$transaction(async (tx) => {
      const data = { status: 'PUBLISHED', publishedAt: new Date() } as const;
      await this.changeDraft(id, updatedAt, data, tx);
      const version = await this.get(id, tx);
      const problems = templateProblems(version);
      if (problems.length > 0) {
        throw new UnprocessableEntityException({ message: 'Анкета не готова', problems });
      }
      await this.record('template.published', actor, id, tx);
      return version;
    });
  }

  async deleteDraft(id: string, actor: AuditActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.templateVersion.deleteMany({ where: { id, status: 'DRAFT' } });
      if (count === 0) throw new NotFoundException('Черновик не найден');
      await this.record('template.draft_deleted', actor, id, tx);
    });
  }

  /** Меняет только черновик и только ту его редакцию, которую видел автор правки. */
  private async changeDraft(
    id: string,
    updatedAt: string,
    data: Prisma.TemplateVersionUpdateManyMutationInput,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    const { count } = await tx.templateVersion.updateMany({
      where: { id, status: 'DRAFT', updatedAt: new Date(updatedAt) },
      data,
    });
    if (count > 0) return;
    await this.get(id, tx);
    throw new ConflictException('Версия опубликована или её изменил другой сотрудник');
  }

  private record(
    action: AuditAction,
    actor: AuditActor,
    id: string,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    return this.audit.record(action, actor, { type: 'TemplateVersion', id }, tx);
  }
}

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
