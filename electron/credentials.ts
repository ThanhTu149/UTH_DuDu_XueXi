import { app, safeStorage } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Lưu tài khoản UTH để tự đăng nhập lại khi phiên Moodle hết hạn.
 *
 * - Chỉ lưu khi người dùng chọn "Ghi nhớ đăng nhập".
 * - File được mã hoá bằng safeStorage (Windows DPAPI / Keychain / libsecret),
 *   nằm trong userData của app, KHÔNG nằm trong repo hay snapshot JSON.
 * - Không bao giờ ghi mật khẩu ra log hay gửi đi đâu ngoài chính cổng đăng nhập UTH.
 */
export interface UthAccount {
  username: string;
  password: string;
}

interface StoredUthAccount extends UthAccount {
  version: 1;
  savedAt: string;
}

function accountPath(): string {
  return path.join(app.getPath('userData'), 'uth-account.bin');
}

export async function saveUthAccount(username: string, password: string): Promise<{ ok: boolean; message?: string }> {
  try {
    if (!username.trim() || !password) return { ok: false, message: 'Tài khoản hoặc mật khẩu đang trống.' };
    if (!(await safeStorage.isAsyncEncryptionAvailable())) {
      return {
        ok: false,
        message: 'Hệ điều hành chưa hỗ trợ mã hoá an toàn — mật khẩu không được lưu. Vẫn có thể đăng nhập bằng cửa sổ UTH.',
      };
    }
    const payload: StoredUthAccount = {
      version: 1,
      username: username.trim(),
      password,
      savedAt: new Date().toISOString(),
    };
    const encrypted = await safeStorage.encryptStringAsync(JSON.stringify(payload));
    fs.mkdirSync(path.dirname(accountPath()), { recursive: true });
    fs.writeFileSync(accountPath(), encrypted, { mode: 0o600 });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: `Không lưu được tài khoản: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

export async function loadUthAccount(): Promise<UthAccount | null> {
  try {
    const file = accountPath();
    if (!fs.existsSync(file)) return null;
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return null;
    const encrypted = fs.readFileSync(file);
    const decrypted = await safeStorage.decryptStringAsync(encrypted);
    let plain = decrypted.result;
    if (decrypted.shouldReEncrypt) {
      try {
        fs.writeFileSync(file, await safeStorage.encryptStringAsync(plain), { mode: 0o600 });
      } catch {
        // Không chặn đăng nhập chỉ vì không ghi lại được bản mã mới.
      }
    }
    const parsed = JSON.parse(plain) as Partial<StoredUthAccount>;
    if (typeof parsed.username !== 'string' || typeof parsed.password !== 'string' || !parsed.username || !parsed.password) {
      return null;
    }
    plain = '';
    return { username: parsed.username, password: parsed.password };
  } catch {
    return null;
  }
}

export function clearUthAccount(): void {
  try {
    if (fs.existsSync(accountPath())) fs.rmSync(accountPath(), { force: true });
  } catch {
    // Không có gì để làm nếu file không xoá được; lần đăng xuất vẫn xoá cookie phiên.
  }
}

export async function getUthAccountHint(): Promise<{ hasSaved: boolean; username: string | null }> {
  const account = await loadUthAccount();
  return { hasSaved: !!account, username: account?.username ?? null };
}
