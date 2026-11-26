'use client';
import { Transaction } from '@/types';
import Modal from '@/components/ui/Modal';
import Receipt from './Receipt';
import Button from '@/components/ui/Button';
import { Printer, X } from 'lucide-react';

interface ReceiptPreviewModalProps {
  open: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  onPrint: () => void;
  printing?: boolean;
  businessName?: string;
  footerLines?: [string, string, string];
}

export default function ReceiptPreviewModal({
  open,
  onClose,
  transaction,
  onPrint,
  printing,
  businessName,
  footerLines,
}: ReceiptPreviewModalProps) {
  if (!transaction) return null;

  return (
    <Modal open={open} onClose={onClose} title="Pratinjau Struk (58mm)" size="sm">
      <div className="bg-gray-100 rounded-lg p-3 mb-4 max-h-[60vh] overflow-y-auto flex justify-center">
        <div className="shadow-sm border border-gray-200 bg-white">
          <Receipt transaction={transaction} businessName={businessName} footerLines={footerLines} />
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={onClose} fullWidth size="md">
          <X size={16} className="mr-1.5" />
          Tutup
        </Button>
        <Button variant="success" onClick={onPrint} loading={printing} fullWidth size="md">
          <Printer size={16} className="mr-1.5" />
          Cetak Struk
        </Button>
      </div>
    </Modal>
  );
}
