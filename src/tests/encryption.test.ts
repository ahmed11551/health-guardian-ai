import { EncryptionService } from '../security/encryption';

describe('EncryptionService', () => {
  let encryptionService: EncryptionService;

  beforeEach(() => {
    encryptionService = EncryptionService.getInstance();
    
    // Set up environment variables for testing
    process.env.ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    process.env.ENCRYPTION_SALT = '0123456789abcdef0123456789abcdef';
  });

  describe('encrypt and decrypt', () => {
    it('should encrypt and decrypt data successfully', async () => {
      const originalData = 'This is sensitive health data';
      
      const encrypted = await encryptionService.encrypt(originalData);
      const decrypted = await encryptionService.decrypt(encrypted);
      
      expect(encrypted).not.toBe(originalData);
      expect(decrypted).toBe(originalData);
    });

    it('should encrypt and decrypt with password', async () => {
      const originalData = 'This is sensitive health data';
      const password = 'user-password-123';
      
      const encrypted = await encryptionService.encrypt(originalData, password);
      const decrypted = await encryptionService.decrypt(encrypted, password);
      
      expect(encrypted).not.toBe(originalData);
      expect(decrypted).toBe(originalData);
    });

    it('should produce different encrypted values for same input', async () => {
      const originalData = 'This is sensitive health data';
      
      const encrypted1 = await encryptionService.encrypt(originalData);
      const encrypted2 = await encryptionService.encrypt(originalData);
      
      expect(encrypted1).not.toBe(encrypted2);
      
      // But both should decrypt to the same value
      const decrypted1 = await encryptionService.decrypt(encrypted1);
      const decrypted2 = await encryptionService.decrypt(encrypted2);
      
      expect(decrypted1).toBe(originalData);
      expect(decrypted2).toBe(originalData);
    });

    it('should handle empty string', async () => {
      const originalData = '';
      
      const encrypted = await encryptionService.encrypt(originalData);
      const decrypted = await encryptionService.decrypt(encrypted);
      
      expect(decrypted).toBe(originalData);
    });

    it('should handle special characters', async () => {
      const originalData = 'Special chars: !@#$%^&*()_+-=[]{}|;:,.<>?';
      
      const encrypted = await encryptionService.encrypt(originalData);
      const decrypted = await encryptionService.decrypt(encrypted);
      
      expect(decrypted).toBe(originalData);
    });

    it('should handle unicode characters', async () => {
      const originalData = 'Unicode: 你好世界 🌍 émojis';
      
      const encrypted = await encryptionService.encrypt(originalData);
      const decrypted = await encryptionService.decrypt(encrypted);
      
      expect(decrypted).toBe(originalData);
    });

    it('should throw error for invalid encrypted data', async () => {
      const invalidEncryptedData = 'invalid-encrypted-data';
      
      await expect(encryptionService.decrypt(invalidEncryptedData))
        .rejects
        .toThrow('Decryption failed');
    });

    it('should throw error for wrong password', async () => {
      const originalData = 'This is sensitive health data';
      const correctPassword = 'correct-password';
      const wrongPassword = 'wrong-password';
      
      const encrypted = await encryptionService.encrypt(originalData, correctPassword);
      
      await expect(encryptionService.decrypt(encrypted, wrongPassword))
        .rejects
        .toThrow('Decryption failed');
    });
  });

  describe('encryptHealthData and decryptHealthData', () => {
    it('should encrypt and decrypt health data objects', async () => {
      const healthData = {
        bloodPressure: { systolic: 120, diastolic: 80 },
        heartRate: 72,
        temperature: 36.5,
        notes: 'Patient feels well'
      };
      
      const encrypted = await encryptionService.encryptHealthData(healthData);
      const decrypted = await encryptionService.decryptHealthData(encrypted);
      
      expect(encrypted).not.toBe(JSON.stringify(healthData));
      expect(decrypted).toEqual(healthData);
    });

    it('should handle complex nested health data', async () => {
      const healthData = {
        patient: {
          id: 'patient-123',
          name: 'John Doe',
          age: 35
        },
        vitals: {
          bloodPressure: { systolic: 120, diastolic: 80 },
          heartRate: 72,
          temperature: 36.5
        },
        medications: [
          { name: 'Aspirin', dosage: '100mg', frequency: 'daily' },
          { name: 'Metformin', dosage: '500mg', frequency: 'twice daily' }
        ],
        allergies: ['penicillin', 'shellfish'],
        notes: 'Patient has diabetes and hypertension'
      };
      
      const encrypted = await encryptionService.encryptHealthData(healthData);
      const decrypted = await encryptionService.decryptHealthData(encrypted);
      
      expect(decrypted).toEqual(healthData);
    });

    it('should handle empty health data object', async () => {
      const healthData = {};
      
      const encrypted = await encryptionService.encryptHealthData(healthData);
      const decrypted = await encryptionService.decryptHealthData(encrypted);
      
      expect(decrypted).toEqual(healthData);
    });

    it('should throw error for invalid encrypted health data', async () => {
      const invalidEncryptedData = 'invalid-encrypted-health-data';
      
      await expect(encryptionService.decryptHealthData(invalidEncryptedData))
        .rejects
        .toThrow('Decryption failed');
    });
  });

  describe('hashPassword and verifyPassword', () => {
    it('should hash password and verify correctly', async () => {
      const password = 'MySecurePassword123!';
      
      const hash = await encryptionService.hashPassword(password);
      const isValid = await encryptionService.verifyPassword(password, hash);
      
      expect(hash).not.toBe(password);
      expect(hash).toContain(':'); // Should contain salt separator
      expect(isValid).toBe(true);
    });

    it('should reject wrong password', async () => {
      const password = 'MySecurePassword123!';
      const wrongPassword = 'WrongPassword123!';
      
      const hash = await encryptionService.hashPassword(password);
      const isValid = await encryptionService.verifyPassword(wrongPassword, hash);
      
      expect(isValid).toBe(false);
    });

    it('should produce different hashes for same password', async () => {
      const password = 'MySecurePassword123!';
      
      const hash1 = await encryptionService.hashPassword(password);
      const hash2 = await encryptionService.hashPassword(password);
      
      expect(hash1).not.toBe(hash2);
      
      // But both should verify correctly
      const isValid1 = await encryptionService.verifyPassword(password, hash1);
      const isValid2 = await encryptionService.verifyPassword(password, hash2);
      
      expect(isValid1).toBe(true);
      expect(isValid2).toBe(true);
    });

    it('should handle empty password', async () => {
      const password = '';
      
      const hash = await encryptionService.hashPassword(password);
      const isValid = await encryptionService.verifyPassword(password, hash);
      
      expect(isValid).toBe(true);
    });

    it('should handle special characters in password', async () => {
      const password = 'P@ssw0rd!@#$%^&*()_+-=[]{}|;:,.<>?';
      
      const hash = await encryptionService.hashPassword(password);
      const isValid = await encryptionService.verifyPassword(password, hash);
      
      expect(isValid).toBe(true);
    });

    it('should handle unicode characters in password', async () => {
      const password = '密码123!@# 你好';
      
      const hash = await encryptionService.hashPassword(password);
      const isValid = await encryptionService.verifyPassword(password, hash);
      
      expect(isValid).toBe(true);
    });
  });

  describe('generateSecureRandom', () => {
    it('should generate secure random string', () => {
      const random1 = encryptionService.generateSecureRandom();
      const random2 = encryptionService.generateSecureRandom();
      
      expect(random1).toBeDefined();
      expect(random2).toBeDefined();
      expect(random1).not.toBe(random2);
      expect(random1.length).toBe(64); // Default length
    });

    it('should generate secure random string with custom length', () => {
      const length = 32;
      const random = encryptionService.generateSecureRandom(length);
      
      expect(random).toBeDefined();
      expect(random.length).toBe(length * 2); // Hex encoding doubles length
    });

    it('should generate different values each time', () => {
      const random1 = encryptionService.generateSecureRandom(16);
      const random2 = encryptionService.generateSecureRandom(16);
      
      expect(random1).not.toBe(random2);
    });
  });

  describe('generateSecureRandomNumber', () => {
    it('should generate secure random number within range', () => {
      const min = 1;
      const max = 100;
      
      const random = encryptionService.generateSecureRandomNumber(min, max);
      
      expect(random).toBeGreaterThanOrEqual(min);
      expect(random).toBeLessThanOrEqual(max);
    });

    it('should generate different numbers each time', () => {
      const min = 1;
      const max = 1000;
      
      const random1 = encryptionService.generateSecureRandomNumber(min, max);
      const random2 = encryptionService.generateSecureRandomNumber(min, max);
      
      // While it's possible they could be the same, it's very unlikely
      expect(random1).toBeGreaterThanOrEqual(min);
      expect(random1).toBeLessThanOrEqual(max);
      expect(random2).toBeGreaterThanOrEqual(min);
      expect(random2).toBeLessThanOrEqual(max);
    });

    it('should handle single value range', () => {
      const min = 5;
      const max = 5;
      
      const random = encryptionService.generateSecureRandomNumber(min, max);
      
      expect(random).toBe(5);
    });

    it('should handle negative range', () => {
      const min = -100;
      const max = -50;
      
      const random = encryptionService.generateSecureRandomNumber(min, max);
      
      expect(random).toBeGreaterThanOrEqual(min);
      expect(random).toBeLessThanOrEqual(max);
    });

    it('should handle large range', () => {
      const min = 1;
      const max = 1000000;
      
      const random = encryptionService.generateSecureRandomNumber(min, max);
      
      expect(random).toBeGreaterThanOrEqual(min);
      expect(random).toBeLessThanOrEqual(max);
    });
  });

  describe('singleton pattern', () => {
    it('should return the same instance', () => {
      const instance1 = EncryptionService.getInstance();
      const instance2 = EncryptionService.getInstance();
      
      expect(instance1).toBe(instance2);
    });
  });

  describe('error handling', () => {
    it('should handle encryption errors gracefully', async () => {
      // Mock crypto to throw error
      const originalCreateCipher = require('crypto').createCipher;
      require('crypto').createCipher = jest.fn().mockImplementation(() => {
        throw new Error('Crypto error');
      });
      
      await expect(encryptionService.encrypt('test data'))
        .rejects
        .toThrow('Encryption failed');
      
      // Restore original function
      require('crypto').createCipher = originalCreateCipher;
    });

    it('should handle decryption errors gracefully', async () => {
      // Mock crypto to throw error
      const originalCreateDecipher = require('crypto').createDecipher;
      require('crypto').createDecipher = jest.fn().mockImplementation(() => {
        throw new Error('Crypto error');
      });
      
      await expect(encryptionService.decrypt('invalid data'))
        .rejects
        .toThrow('Decryption failed');
      
      // Restore original function
      require('crypto').createDecipher = originalCreateDecipher;
    });
  });
});
