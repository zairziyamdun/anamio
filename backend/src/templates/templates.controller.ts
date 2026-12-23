import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { AuditActor } from '../audit/audit.service';
import { StaffActor } from '../auth/audit-actor';
import { Roles } from '../auth/auth.decorators';
import {
  CreateDraftDto,
  DraftRevisionDto,
  SaveDraftDto,
  SpecialtyParamDto,
  TemplateDto,
  TemplateVersionDto,
} from './templates.dto';
import { TemplatesService } from './templates.service';

/** Конструктор анкет. */
@Controller('templates')
@Roles('ADMIN')
@ApiCookieAuth()
export class TemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  @Get()
  @ApiOperation({ operationId: 'listTemplates', summary: 'Шаблоны всех специальностей' })
  @ApiOkResponse({ type: [TemplateDto] })
  list(): Promise<TemplateDto[]> {
    return this.templates.list();
  }

  @Post(':specialty/draft')
  @ApiOperation({ operationId: 'createTemplateDraft', summary: 'Начать новую версию' })
  @ApiCreatedResponse({ type: TemplateVersionDto })
  @ApiConflictResponse({ description: 'Черновик уже есть' })
  createDraft(
    @Param() { specialty }: SpecialtyParamDto,
    @Body() { empty }: CreateDraftDto,
    @StaffActor() actor: AuditActor,
  ): Promise<TemplateVersionDto> {
    return this.templates.createDraft(specialty, empty, actor);
  }

  @Get('versions/:id')
  @ApiOperation({ operationId: 'getTemplateVersion', summary: 'Версия с вопросами' })
  @ApiOkResponse({ type: TemplateVersionDto })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<TemplateVersionDto> {
    return this.templates.get(id);
  }

  @Put('versions/:id')
  @ApiOperation({ operationId: 'saveTemplateDraft', summary: 'Сохранить черновик целиком' })
  @ApiOkResponse({ type: TemplateVersionDto })
  @ApiConflictResponse({ description: 'Версия опубликована или её изменил другой сотрудник' })
  save(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: SaveDraftDto,
    @StaffActor() actor: AuditActor,
  ): Promise<TemplateVersionDto> {
    return this.templates.saveDraft(id, input, actor);
  }

  @Post('versions/:id/publish')
  @HttpCode(200)
  @ApiOperation({ operationId: 'publishTemplate', summary: 'Опубликовать черновик' })
  @ApiOkResponse({ type: TemplateVersionDto })
  @ApiConflictResponse({ description: 'Версия опубликована или её изменил другой сотрудник' })
  @ApiUnprocessableEntityResponse({ description: 'Анкета не готова: список проблем' })
  publish(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { updatedAt }: DraftRevisionDto,
    @StaffActor() actor: AuditActor,
  ): Promise<TemplateVersionDto> {
    return this.templates.publish(id, updatedAt, actor);
  }

  @Delete('versions/:id')
  @HttpCode(204)
  @ApiOperation({ operationId: 'deleteTemplateDraft', summary: 'Удалить черновик' })
  @ApiNoContentResponse()
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @StaffActor() actor: AuditActor,
  ): Promise<void> {
    return this.templates.deleteDraft(id, actor);
  }
}
