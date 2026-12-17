// SPDX-License-Identifier: MIT
/**
 * result.ts — discriminated Result type.
 *
 * Every service that can fail structurally (missing data, out-of-range input)
 * returns `Result<T, AppError>` instead of `null` or throwing. This keeps the
 * caller in control and makes the failure reason inspectable rather than opaque.
 *
 * Landing this type is Parrot Dose Week 1 (foundation). Callers converted in
 * the same PR: `calculateArudhaPada` (Arudha Dose Week 1).
 */

export interface AppError {
  /** Stable machine code, e.g. `E_HOUSE_RANGE`, `E_LORD_MISSING`. */
  code: `E_${string}`;
  message: string;
  /** JSON-path style context, e.g. `['houseNumber']`. */
  path?: string[];
}

export type Result<T, E extends AppError = AppError> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E extends AppError>(error: E): Result<never, E> => ({ ok: false, error });
