// Printer service abstraction
import { Transaction } from '@/types';

export interface ReceiptPrinter {
  connect(): Promise<boolean>;
  disconnect(): Promise<void>;
  printReceipt(transaction: Transaction, businessName?: string): Promise<boolean>;
  getConnectionStatus(): { connected: boolean; deviceName?: string; type: string };
}

// Browser-based print fallback
export class BrowserReceiptPrinter implements ReceiptPrinter {
  private status = { connected: true, deviceName: 'Browser Print', type: 'browser' as const };

  async connect(): Promise<boolean> {
    return true; // Browser print is always available
  }

  async disconnect(): Promise<void> {
    // No-op for browser
  }

  async printReceipt(): Promise<boolean> {
    try {
      window.print();
      return true;
    } catch (error) {
      console.error('Browser print failed:', error);
      return false;
    }
  }

  getConnectionStatus() {
    return this.status;
  }
}

// Bluetooth ESC/POS printer (placeholder for native implementation)
export class BluetoothReceiptPrinter implements ReceiptPrinter {
  private connected = false;
  private deviceName = '';

  async connect(): Promise<boolean> {
    // This requires native Android bridge (Capacitor plugin)
    // Check if Web Bluetooth API is available
    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      try {
        // Web Bluetooth API - limited support on Android Chrome
        const device = await (navigator as any).bluetooth.requestDevice({
          filters: [{ services: ['000018f0-0000-1000-8000-00805f9b34fb'] }],
          optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb'],
        });
        this.deviceName = device.name || 'Bluetooth Printer';
        this.connected = true;
        return true;
      } catch (error) {
        console.error('Bluetooth connection failed:', error);
        this.connected = false;
        return false;
      }
    }
    
    // Fallback: check for Capacitor native bridge
    if (typeof (window as any).Capacitor !== 'undefined') {
      // Will be handled by native plugin
      console.log('Capacitor detected - native Bluetooth printing available');
      return false;
    }

    console.warn('Bluetooth printing not available in this environment');
    return false;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.deviceName = '';
  }

  async printReceipt(): Promise<boolean> {
    if (!this.connected) {
      throw new Error('Printer belum terhubung. Silakan hubungkan printer terlebih dahulu.');
    }
    // Native implementation would go here
    // ESC/POS command generation would be handled by native plugin
    return false;
  }

  getConnectionStatus() {
    return {
      connected: this.connected,
      deviceName: this.deviceName,
      type: 'bluetooth' as const,
    };
  }
}

// Factory to get the appropriate printer
export function createPrinter(type: 'browser' | 'bluetooth' = 'browser'): ReceiptPrinter {
  switch (type) {
    case 'bluetooth':
      return new BluetoothReceiptPrinter();
    case 'browser':
    default:
      return new BrowserReceiptPrinter();
  }
}

// Singleton printer manager
class PrinterManager {
  private printer: ReceiptPrinter;
  private printerType: 'browser' | 'bluetooth' = 'browser';

  constructor() {
    this.printer = new BrowserReceiptPrinter();
  }

  setPrinterType(type: 'browser' | 'bluetooth') {
    this.printerType = type;
    this.printer = createPrinter(type);
  }

  getPrinter(): ReceiptPrinter {
    return this.printer;
  }

  getPrinterType(): string {
    return this.printerType;
  }

  getStatus() {
    return this.printer.getConnectionStatus();
  }
}

export const printerManager = new PrinterManager();
