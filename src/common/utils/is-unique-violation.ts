import { QueryFailedError } from 'typeorm';

/** PostgreSQL 의 유니크 위반(23505)인지. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === '23505'
  );
}
