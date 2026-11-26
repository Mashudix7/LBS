'use client';
import { useState, useEffect } from 'react';
import { Plus, Printer, Save, RotateCcw, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { useTransaction } from '@/hooks/useTransaction';
import TransactionItemCard from '@/components/transaction/TransactionItemCard';
import TransactionSummary from '@/components/transaction/TransactionSummary';
import ReceiptPreviewModal from '@/components/receipt/ReceiptPreviewModal';
import Receipt from '@/components/receipt/Receipt';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { printerManager } from '@/services/printer';
import { getAppSettings } from '@/services/database';
import { formatRupiah, formatWeight } from '@/lib/utils';
import { Transaction } from '@/types';
import toast from 'react-hot-toast';

export default function PurchaseTransactionPage() {
  const {
    items,
    materials,
    saving,
    lastSaved,
    pendingNewMaterials,
    addItem,
    removeItem,
    updateItem,
    selectMaterial,
    clearTransaction,
    hasUnsavedChanges,
    getTotalWeight,
    getTotalAmount,
    getItemCount,
    saveTransaction,
    saveNewMaterialsToCatalog,
    setPendingNewMaterials,
  } = useTransaction();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [resultModalOpen, setResultModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState(false);
  const [savedTxForReceipt, setSavedTxForReceipt] = useState<Transaction | null>(null);
  const [businessName, setBusinessName] = useState('LAPAK BESI SANIA');
  const [footerLines, setFooterLines] = useState<[string, string, string]>([
    'Terima kasih telah bertransaksi di Lapak Besi Sania.',
    '',
    'Kami tunggu kedatangan Anda kembali.',
  ]);

  useEffect(() => {
    getAppSettings()
      .then((s) => {
        setBusinessName(s.business_name);
        setFooterLines([s.receipt_footer_1, '', s.receipt_footer_3]);
      })
      .catch(() => {});
  }, []);

  // Warn before leaving page with unsaved items
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges() && !lastSaved) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges, lastSaved]);

  async function attemptPrint(tx: Transaction): Promise<boolean> {
    setPrinting(true);
    setPrintError(false);
    try {
      const printer = printerManager.getPrinter();
      const status = printer.getConnectionStatus();
      if (!status.connected && printerManager.getPrinterType() === 'bluetooth') {
        throw new Error('Printer Bluetooth belum terhubung');
      }
      await new Promise((r) => setTimeout(r, 150));
      const ok = await printer.printReceipt(tx, businessName);
      if (!ok) {
        setPrintError(true);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Print failed:', err);
      setPrintError(true);
      return false;
    } finally {
      setPrinting(false);
    }
  }

  async function handleSaveAndPrint() {
    const tx = await saveTransaction();
    if (!tx) return;
    setSavedTxForReceipt(tx);
    setResultModalOpen(true);
    const printed = await attemptPrint(tx);
    if (!printed) {
      toast.error('Transaksi berhasil disimpan, tetapi printer belum berhasil mencetak.');
    }
  }

  async function handleSaveOnly() {
    const tx = await saveTransaction();
    if (!tx) return;
    setSavedTxForReceipt(tx);
    setPrintError(false);
    setResultModalOpen(true);
  }

  async function handleReprint() {
    const tx = savedTxForReceipt || lastSaved;
    if (!tx) return;
    const printed = await attemptPrint(tx);
    if (!printed) {
      toast.error('Printer belum berhasil mencetak. Silakan cek pengaturan printer atau gunakan pratinjau.');
    }
  }

  function handleStartNew() {
    clearTransaction();
    setSavedTxForReceipt(null);
    setPrintError(false);
    setResultModalOpen(false);
    setPreviewOpen(false);
  }

  const totalWeight = getTotalWeight();
  const totalAmount = getTotalAmount();
  const itemCount = getItemCount();

  return (
    <div className="space-y-4">
      {/* Hidden printable area using exact saved transaction data */}
      {savedTxForReceipt && (
        <div className="hidden print:block">
          <Receipt
            transaction={savedTxForReceipt}
            businessName={businessName}
            footerLines={footerLines}
          />
        </div>
      )}

      {/* Transaction Items List */}
      <div className="space-y-3">
        {items.map((item, idx) => (
          <TransactionItemCard
            key={item.tempId}
            item={item}
            index={idx}
            materials={materials}
            canRemove={items.length > 1}
            onUpdate={(field, val) => updateItem(item.tempId, field, val)}
            onSelectMaterial={(mat) => selectMaterial(item.tempId, mat)}
            onRemove={() => removeItem(item.tempId)}
          />
        ))}
      </div>

      {/* Add Item Button */}
      <Button
        type="button"
        variant="outline"
        fullWidth
        size="md"
        onClick={addItem}
        className="border-dashed border-gray-300 text-gray-800 hover:bg-gray-100"
      >
        <Plus size={18} className="mr-1.5" />
        Tambah Barang
      </Button>

      {/* Summary */}
      <TransactionSummary
        totalWeight={totalWeight}
        totalAmount={totalAmount}
        itemCount={itemCount}
      />

      {/* Primary & Secondary Actions */}
      <div className="space-y-2.5 pt-1">
        <Button
          type="button"
          variant="success"
          fullWidth
          size="lg"
          loading={saving || printing}
          onClick={handleSaveAndPrint}
          className="font-bold tracking-wide"
        >
          <Printer size={20} className="mr-2" />
          SIMPAN & PRINT
        </Button>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="primary"
            size="md"
            loading={saving}
            onClick={handleSaveOnly}
          >
            <Save size={18} className="mr-1.5" />
            Simpan
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            onClick={() => {
              if (hasUnsavedChanges()) {
                setConfirmClearOpen(true);
              } else {
                handleStartNew();
              }
            }}
          >
            <RotateCcw size={18} className="mr-1.5" />
            Bersihkan
          </Button>
        </div>
      </div>

      {/* Success Popup Modal — keluar langsung mulai transaksi baru */}
      <Modal
        open={resultModalOpen && !!savedTxForReceipt}
        onClose={handleStartNew}
        title={printError ? 'Printer Belum Mencetak' : 'Transaksi Berhasil'}
        size="sm"
      >
        {savedTxForReceipt && (
          <div className="space-y-4">
            <div className="flex flex-col items-center text-center space-y-2 py-2">
              {printError ? (
                <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                  <AlertTriangle size={30} />
                </div>
              ) : (
                <div className="w-14 h-14 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
                  <CheckCircle2 size={30} />
                </div>
              )}
              <p className="text-sm font-medium text-gray-700">
                {printError
                  ? 'Transaksi berhasil disimpan, tetapi printer belum berhasil mencetak.'
                  : 'Data transaksi sudah tersimpan.'}
              </p>
              <div className="w-full bg-gray-50 rounded-xl p-3 border border-gray-200 space-y-1 text-sm">
                <p className="text-xs text-gray-500">No. {savedTxForReceipt.transaction_number}</p>
                <p className="text-lg font-bold text-green-700">
                  {formatRupiah(savedTxForReceipt.total_amount)}
                </p>
                <p className="text-xs text-gray-600">
                  {formatWeight(savedTxForReceipt.total_weight)} kg • {savedTxForReceipt.total_items} jenis
                </p>
              </div>
            </div>

            {pendingNewMaterials.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-2">
                <div className="flex items-start gap-2 text-xs text-blue-900">
                  <Sparkles size={15} className="text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    Simpan barang baru ke katalog? <strong>{pendingNewMaterials.join(', ')}</strong>
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => setPendingNewMaterials([])}
                  >
                    Nanti
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={() => saveNewMaterialsToCatalog(pendingNewMaterials)}
                  >
                    Simpan
                  </Button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="primary"
                size="md"
                onClick={handleReprint}
                loading={printing}
              >
                <Printer size={16} className="mr-1.5" />
                Cetak Ulang
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => setPreviewOpen(true)}
              >
                Pratinjau
              </Button>
            </div>

            <Button
              variant="success"
              size="lg"
              fullWidth
              onClick={handleStartNew}
            >
              Transaksi Baru
            </Button>
          </div>
        )}
      </Modal>

      {/* Confirm Clear Modal */}
      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Bersihkan Transaksi?"
        size="sm"
      >
        <p className="text-sm text-gray-600 mb-4">
          Semua item pada form ini akan dihapus. Lanjutkan?
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            fullWidth
            onClick={() => setConfirmClearOpen(false)}
          >
            Batal
          </Button>
          <Button
            variant="danger"
            fullWidth
            onClick={() => {
              handleStartNew();
              setConfirmClearOpen(false);
            }}
          >
            Ya, Bersihkan
          </Button>
        </div>
      </Modal>

      {/* Receipt Preview Modal */}
      <ReceiptPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        transaction={savedTxForReceipt}
        onPrint={handleReprint}
        printing={printing}
        businessName={businessName}
        footerLines={footerLines}
      />
    </div>
  );
}
