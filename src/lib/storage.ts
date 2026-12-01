export type SettingKind = 'project' | 'schedule';
export type StoredSettingEnvelope<T> = { empty: true } | { data: T };

function getLocalSettingKey(uid: string, kind: SettingKind): string {
  return `absensi-kp:${kind}:${uid}`;
}

export function parseEnvelopePayload<T>(raw: string): StoredSettingEnvelope<T> | null {
  try {
    const parsed = JSON.parse(raw) as StoredSettingEnvelope<T>;
    if (parsed && typeof parsed === 'object') {
      if ('empty' in parsed && parsed.empty === true) return { empty: true };
      if ('data' in parsed && parsed.data && typeof parsed.data === 'object') {
        return { data: parsed.data };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function readLocalSetting<T>(uid: string, kind: SettingKind): StoredSettingEnvelope<T> | null {
  try {
    const raw = window.localStorage.getItem(getLocalSettingKey(uid, kind));
    return raw ? parseEnvelopePayload<T>(raw) : null;
  } catch {
    return null;
  }
}

export function writeLocalSetting<T>(
  uid: string,
  kind: SettingKind,
  envelope: StoredSettingEnvelope<T>
): void {
  try {
    window.localStorage.setItem(getLocalSettingKey(uid, kind), JSON.stringify(envelope));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser
  }
}

export function removeLocalSetting(uid: string, kind: SettingKind): void {
  try {
    window.localStorage.removeItem(getLocalSettingKey(uid, kind));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser
  }
}

export function resolveSettingValue<T>(
  envelope: StoredSettingEnvelope<T> | null,
  ownerFallback: T | null
): T | null {
  if (!envelope) return ownerFallback;
  if ('empty' in envelope && envelope.empty) return null;
  return 'data' in envelope ? envelope.data : ownerFallback;
}

export function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'permission-denied' || msg.toLowerCase().includes('permission');
}
