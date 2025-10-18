import { createCipher, createDecipher, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

export class EncryptionService {
  private static instance: EncryptionService;
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32;
  private readonly ivLength = 16;
  private readonly tagLength = 16;

  public static getInstance(): EncryptionService {
    if (!EncryptionService.instance) {
      EncryptionService.instance = new EncryptionService();
    }
    return EncryptionService.instance;
  }

  /**
   * Encrypt data
   */
  async encrypt(data: string, password?: string): Promise<string> {
    try {
      const key = password ? await this.deriveKey(password) : await this.getMasterKey();
      const iv = randomBytes(this.ivLength);
      
      const cipher = createCipher(this.algorithm, key);
      cipher.setAAD(Buffer.from('health-guardian-encryption'));
      
      let encrypted = cipher.update(data, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag();
      
      return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Encryption failed');
    }
  }

  /**
   * Decrypt data
   */
  async decrypt(encryptedData: string, password?: string): Promise<string> {
    try {
      const key = password ? await this.deriveKey(password) : await this.getMasterKey();
      
      const [ivHex, authTagHex, encrypted] = encryptedData.split(':');
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      
      const decipher = createDecipher(this.algorithm, key);
      decipher.setAAD(Buffer.from('health-guardian-encryption'));
      decipher.setAuthTag(authTag);
      
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Decryption failed');
    }
  }

  /**
   * Encrypt health data
   */
  async encryptHealthData(data: any): Promise<string> {
    const jsonData = JSON.stringify(data);
    return await this.encrypt(jsonData);
  }

  /**
   * Decrypt health data
   */
  async decryptHealthData(encryptedData: string): Promise<any> {
    const decrypted = await this.decrypt(encryptedData);
    return JSON.parse(decrypted);
  }

  /**
   * Hash password
   */
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await scryptAsync(password, salt, 64) as Buffer;
    return salt.toString('hex') + ':' + hash.toString('hex');
  }

  /**
   * Verify password
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    const [saltHex, hashHex] = hash.split(':');
    const salt = Buffer.from(saltHex, 'hex');
    const hashBuffer = Buffer.from(hashHex, 'hex');
    
    const derivedHash = await scryptAsync(password, salt, 64) as Buffer;
    return derivedHash.equals(hashBuffer);
  }

  /**
   * Generate secure random string
   */
  generateSecureRandom(length: number = 32): string {
    return randomBytes(length).toString('hex');
  }

  /**
   * Generate secure random number
   */
  generateSecureRandomNumber(min: number, max: number): number {
    const range = max - min + 1;
    const bytesNeeded = Math.ceil(Math.log2(range) / 8);
    const maxValidValue = Math.floor(256 ** bytesNeeded / range) * range - 1;
    
    let randomValue: number;
    do {
      const randomBytes = randomBytes(bytesNeeded);
      randomValue = randomBytes.readUIntBE(0, bytesNeeded);
    } while (randomValue > maxValidValue);
    
    return min + (randomValue % range);
  }

  private async deriveKey(password: string): Promise<Buffer> {
    const salt = Buffer.from(process.env.ENCRYPTION_SALT!, 'hex');
    return await scryptAsync(password, salt, this.keyLength) as Buffer;
  }

  private async getMasterKey(): Promise<Buffer> {
    return Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
  }
}
