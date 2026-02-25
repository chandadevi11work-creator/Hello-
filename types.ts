
export interface VaultVideo {
  id: string;
  name: string;
  type: string;
  size: number;
  encryptedData: ArrayBuffer;
  iv: Uint8Array;
  salt: Uint8Array;
  createdAt: number;
}

export enum AppState {
  SETUP_PIN = 'SETUP_PIN',
  LOCKED = 'LOCKED',
  UNLOCKED = 'UNLOCKED'
}
