/**
 * Simple encryption utility for storing sensitive data like API keys
 * Note: This is a basic implementation. For production, consider using a more robust encryption library
 */

export class SimpleEncryption {
  private static readonly KEY_PREFIX = 'lucce_enc_';

  /**
   * Generate a simple encryption key from user ID
   */
  private static generateKey(userId: string): string {
    // In a real app, you'd want to use a proper key derivation function
    // This is a simplified version for demonstration
    const baseKey = `${this.KEY_PREFIX}${userId}`;
    return btoa(baseKey).substring(0, 32);
  }

  /**
   * Simple XOR encryption (not cryptographically secure, but better than plain text)
   */
  private static xorEncrypt(text: string, key: string): string {
    let result = '';
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(
        text.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      );
    }
    return btoa(result);
  }

  /**
   * Simple XOR decryption
   */
  private static xorDecrypt(encryptedText: string, key: string): string {
    try {
      const text = atob(encryptedText);
      let result = '';
      for (let i = 0; i < text.length; i++) {
        result += String.fromCharCode(
          text.charCodeAt(i) ^ key.charCodeAt(i % key.length)
        );
      }
      return result;
    } catch (error) {
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Encrypt sensitive data for storage
   */
  static encrypt(userId: string, data: string): string {
    if (!data) return '';
    const key = this.generateKey(userId);
    return this.xorEncrypt(data, key);
  }

  /**
   * Decrypt sensitive data from storage
   */
  static decrypt(userId: string, encryptedData: string): string {
    if (!encryptedData) return '';
    const key = this.generateKey(userId);
    return this.xorDecrypt(encryptedData, key);
  }

  /**
   * Check if a string appears to be encrypted
   */
  static isEncrypted(data: string): boolean {
    try {
      // Try to decode as base64
      atob(data);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Secure storage utility for sensitive data
 */
export class SecureStorage {
  /**
   * Store sensitive data with encryption
   */
  static async storeSecure(userId: string, key: string, value: string): Promise<void> {
    const encrypted = SimpleEncryption.encrypt(userId, value);
    localStorage.setItem(`secure_${userId}_${key}`, encrypted);
  }

  /**
   * Retrieve sensitive data with decryption
   */
  static async getSecure(userId: string, key: string): Promise<string | null> {
    const encrypted = localStorage.getItem(`secure_${userId}_${key}`);
    if (!encrypted) return null;
    
    try {
      return SimpleEncryption.decrypt(userId, encrypted);
    } catch (error) {
      console.error('Failed to decrypt secure data:', error);
      return null;
    }
  }

  /**
   * Remove secure data
   */
  static async removeSecure(userId: string, key: string): Promise<void> {
    localStorage.removeItem(`secure_${userId}_${key}`);
  }

  /**
   * Clear all secure data for a user
   */
  static async clearUserSecureData(userId: string): Promise<void> {
    const keys = Object.keys(localStorage);
    const userPrefix = `secure_${userId}_`;
    
    keys.forEach(key => {
      if (key.startsWith(userPrefix)) {
        localStorage.removeItem(key);
      }
    });
  }
}
