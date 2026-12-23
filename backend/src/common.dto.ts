import { isDate } from '@anamio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { registerDecorator } from 'class-validator';

/** Настоящая дата в виде YYYY-MM-DD. */
export function IsCalendarDate(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'isCalendarDate',
      target: target.constructor,
      propertyName: String(propertyName),
      options: { message: `${String(propertyName)}: ожидается дата YYYY-MM-DD` },
      validator: { validate: isDate },
    });
}

export class DayQueryDto {
  @ApiProperty({ format: 'date', description: 'День по времени клиники' })
  @IsCalendarDate()
  date: string;
}

const MAX_VALUE_LENGTH = 50;

/** Значение условия: вариант ответа или шаг шкалы. */
export function IsStringOrNumber(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'isStringOrNumber',
      target: target.constructor,
      propertyName: String(propertyName),
      options: { message: `${String(propertyName)}: ожидается строка или число` },
      validator: {
        validate: (value: unknown) =>
          Number.isFinite(value) || (typeof value === 'string' && value.length <= MAX_VALUE_LENGTH),
      },
    });
}
