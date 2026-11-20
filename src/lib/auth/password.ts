import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import type { ScryptOptions } from "node:crypto";

// Хеширование паролей через scrypt из стандартной библиотеки Node.
// Внешние зависимости не нужны.
//
// Формат хранения (версионированный, самодостаточный):
//   scrypt$1$N$r$p$<salt base64url>$<hash base64url>
//
// Параметры лежат в самой строке, поэтому их можно поднять в будущем,
// не ломая уже сохранённые хеши: старые продолжают проверяться с теми
// параметрами, с которыми были созданы.

const SCHEME = "scrypt";
const VERSION = "1";

// 2^15 = 32768 → ~32 МБ памяти на один хеш. Компромисс для serverless:
// заметно дороже дефолтных 2^14, но не упирается в лимиты памяти функции.
const COST_N = 32768;
const BLOCK_R = 8;
const PARALLEL_P = 1;

const SALT_BYTES = 16;
const KEY_BYTES = 64;
// Node по умолчанию разрешает scrypt не более 32 МБ памяти,
// а 128 * N * r здесь = 32 МБ, поэтому лимит поднимаем явно.
const MAX_MEM = 128 * 1024 * 1024;

function scrypt(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // salt передаётся как Buffer, чтобы Node не применил к строке
    // дополнительную нормализацию — хеш должен быть воспроизводим.
    scryptCallback(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derivedKey = await scrypt(password, salt, KEY_BYTES, {
    N: COST_N,
    r: BLOCK_R,
    p: PARALLEL_P,
    maxmem: MAX_MEM,
  });

  return [
    SCHEME,
    VERSION,
    COST_N,
    BLOCK_R,
    PARALLEL_P,
    salt.toString("base64url"),
    derivedKey.toString("base64url"),
  ].join("$");
}

const STORED_PATTERN =
  /^scrypt\$1\$(\d{1,7})\$(\d{1,3})\$(\d{1,3})\$([A-Za-z0-9_-]{16,128})\$([A-Za-z0-9_-]{16,256})$/;

// Проверка пароля по сохранённой строке.
// Любая проблема с форматом — это «не подходит», а не исключение:
// вызывающий код не должен различать «битый хеш» и «неверный пароль».
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  if (typeof password !== "string" || typeof stored !== "string") return false;

  const match = STORED_PATTERN.exec(stored);
  if (!match) return false;

  const costN = Number(match[1]);
  const blockR = Number(match[2]);
  const parallelP = Number(match[3]);

  // Ограничения защищают от «злонамеренно дорогой» строки из БД.
  if (
    !Number.isSafeInteger(costN) ||
    !Number.isSafeInteger(blockR) ||
    !Number.isSafeInteger(parallelP) ||
    costN < 16384 ||
    costN > 1048576 ||
    blockR < 1 ||
    blockR > 32 ||
    parallelP < 1 ||
    parallelP > 16
  ) {
    return false;
  }

  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(match[4], "base64url");
    expected = Buffer.from(match[5], "base64url");
  } catch {
    return false;
  }
  if (salt.length < 8 || expected.length < 16) return false;

  let actual: Buffer;
  try {
    actual = await scrypt(password, salt, expected.length, {
      N: costN,
      r: blockR,
      p: parallelP,
      maxmem: MAX_MEM,
    });
  } catch {
    return false;
  }

  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

// Хеш-заглушка для выравнивания времени ответа на входе:
// когда пользователь с таким email не найден, мы всё равно считаем
// scrypt, чтобы по задержке нельзя было определить существование аккаунта.
let timingHashPromise: Promise<string> | null = null;

export function getTimingEqualizerHash(): Promise<string> {
  if (!timingHashPromise) {
    timingHashPromise = hashPassword(randomBytes(32).toString("hex"));
  }
  return timingHashPromise;
}
