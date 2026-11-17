import {
  type ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { z } from 'zod';

/** A class whose static `schema` the global pipe validates against. Create with zodDto(). */
export interface ZodDtoClass<S extends z.ZodType = z.ZodType> {
  new (): z.output<S>;
  schema: S;
}

/**
 * Turns a zod schema into a DTO class for controller parameters:
 *   class CreateProjectDto extends zodDto(createProjectSchema) {}
 *   create(@Body() body: CreateProjectDto) { ... }
 */
export function zodDto<S extends z.ZodType>(schema: S): ZodDtoClass<S> {
  class ZodDto {
    static schema = schema;
  }
  return ZodDto as unknown as ZodDtoClass<S>;
}

function isZodDto(metatype: unknown): metatype is ZodDtoClass {
  return (
    typeof metatype === 'function' &&
    'schema' in metatype &&
    (metatype as { schema: unknown }).schema instanceof z.ZodType
  );
}

/** Global pipe: every @Body/@Query/@Param typed with a zodDto() class is parsed by its schema. */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (!isZodDto(metadata.metatype)) return value;
    const result = metadata.metatype.schema.safeParse(value);
    if (result.success) return result.data;
    throw new BadRequestException({
      message: 'Validation failed',
      issues: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
}
