import { registerDecorator, ValidationOptions } from 'class-validator';

/**
 * IANA 시간대 이름(`Asia/Seoul`)인지. Node 는 `+09:00` 같은 시차도 받아 주지만
 * 서머타임을 알 수 없어서 이름만 허용한다.
 */
export function IsTimeZone(options?: ValidationOptions): PropertyDecorator {
  return (target, propertyName) => {
    registerDecorator({
      name: 'isTimeZone',
      target: target.constructor,
      propertyName: propertyName as string,
      options,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string' || !/^[A-Za-z]/.test(value)) {
            return false;
          }

          try {
            new Intl.DateTimeFormat('en-US', { timeZone: value });
            return true;
          } catch {
            return false;
          }
        },
      },
    });
  };
}
