import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import 'reflect-metadata';

import { PaginationDto } from './pagination.dto';

const toDto = (plain: Record<string, unknown>) =>
  plainToInstance(PaginationDto, plain);

describe('PaginationDto', () => {
  it('applies defaults', async () => {
    const dto = toDto({});
    expect(dto.limit).toBe(10);
    expect(dto.offset).toBe(0);
    expect(await validate(dto)).toHaveLength(0);
  });

  it('casts query strings to numbers', async () => {
    const dto = toDto({ limit: '25', offset: '5' });
    expect(dto.limit).toBe(25);
    expect(dto.offset).toBe(5);
    expect(await validate(dto)).toHaveLength(0);
  });

  it.each([
    [{ limit: '0' }, 'limit'],
    [{ limit: '51' }, 'limit'],
    [{ offset: '-1' }, 'offset'],
    [{ limit: 'abc' }, 'limit'],
  ])('rejects %p', async (plain, property) => {
    const errors = await validate(toDto(plain));
    expect(errors.map((e) => e.property)).toContain(property);
  });
});
