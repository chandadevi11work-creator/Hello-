
export class EncryptionService {
  private static ITERATIONS = 100000;
  private static KEY_LEN = 256;

  private static async deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const baseKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(pin),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: this.ITERATIONS,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: this.KEY_LEN },
      false,
      ['encrypt', 'decrypt']
    );
  }

  static async encrypt(file: File, pin: string): Promise<{ data: ArrayBuffer; iv: Uint8Array; salt: Uint8Array }> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await this.deriveKey(pin, salt);
    
    const fileBuffer = await file.arrayBuffer();
    const encryptedData = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      fileBuffer
    );

    return { data: encryptedData, iv, salt };
  }

  static async decrypt(encryptedData: ArrayBuffer, pin: string, iv: Uint8Array, salt: Uint8Array): Promise<ArrayBuffer> {
    const key = await this.deriveKey(pin, salt);
    try {
      return await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        encryptedData
      );
    } catch (e) {
      throw new Error('Decryption failed. Incorrect PIN or corrupted data.');
    }
  }
}
