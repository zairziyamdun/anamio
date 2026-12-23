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
