import { TransformFnParams } from 'class-transformer';

/** 요청 DTO 의 `@Transform`. 문자열이 아니면 그대로 두어 검증에서 걸리게 한다. */
export function trimText({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export function trimTexts({ value }: TransformFnParams): unknown {
  if (!Array.isArray(value)) return value;

  return value.map((item: unknown) =>
    typeof item === 'string' ? item.trim() : item,
  );
}
