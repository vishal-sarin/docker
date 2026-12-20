import { Printer, X } from 'lucide-react';
import type { CollectionEntry, DairySettings } from '../types';

interface Props {
  entry: CollectionEntry | null;
  settings: DairySettings | null;
  t: Record<string, string>;
  onClose: () => void;
}

export function ReceiptModal({ entry, settings, t, onClose }: Props) {
  if (!entry) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="receipt-paper">
          <div style={{ textAlign: 'center', marginBottom: 10 }}>
            <strong>{settings?.dairy_name || 'AMCS Dairy Society'}</strong>
            <div style={{ fontSize: '0.8rem' }}>{settings?.address}</div>
            <div style={{ fontSize: '0.8rem' }}>{settings?.phone}</div>
            <hr />
            <strong>{t.slipTitle}</strong>
          </div>
          <div>{t.date}: {entry.collection_date}</div>
          <div>{t.shift}: {t[entry.shift] || entry.shift}</div>
          <div>{t.farmerCode}: {entry.farmer_code}</div>
          <div>{t.farmerName}: {entry.farmer_name}</div>
          <div>{t.milkType}: {t[entry.milk_type] || entry.milk_type}</div>
          <hr />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{t.litres}:</span>
            <strong>{entry.litres.toFixed(2)} L</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{t.fat}:</span>
            <strong>{entry.fat.toFixed(1)} %</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{t.snf}:</span>
            <strong>{entry.snf.toFixed(2)} %</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{t.ratePerLitre}:</span>
            <strong>₹ {entry.rate_per_litre.toFixed(2)}</strong>
          </div>
          <hr />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem' }}>
            <strong>{t.totalAmount}:</strong>
            <strong>₹ {entry.total_amount.toFixed(2)}</strong>
          </div>
          <hr />
          <div style={{ textAlign: 'center', fontSize: '0.78rem' }}>{t.thankYou}</div>
        </div>

        <div className="btn-row" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>
            <X size={16} /> {t.close}
          </button>
          <button className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={16} /> {t.printNow}
          </button>
        </div>
      </div>
    </div>
  );
}
