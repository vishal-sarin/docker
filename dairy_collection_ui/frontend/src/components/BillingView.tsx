import { useEffect, useState } from 'react';
import { IndianRupee } from 'lucide-react';
import { api } from '../api/client';
import type { BillingSummaryItem } from '../types';

interface Props {
  t: Record<string, string>;
}

export function BillingView({ t }: Props) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const tenDaysAgo = new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10);
  const [fromDate, setFromDate] = useState(tenDaysAgo);
  const [toDate, setToDate] = useState(todayStr);
  const [rows, setRows] = useState<BillingSummaryItem[]>([]);
  const [activeFarmer, setActiveFarmer] = useState<BillingSummaryItem | null>(null);
  const [txType, setTxType] = useState<'payout' | 'advance' | 'feed_deduction' | 'bonus'>('payout');
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');

  const load = async () => {
    const data = await api.getBillingSummary(fromDate, toDate);
    setRows(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFarmer) return;
    await api.createTransaction({
      tx_date: todayStr,
      farmer_id: activeFarmer.farmer_id,
      tx_type: txType,
      amount: parseFloat(amount),
      payment_mode: 'cash',
      remarks,
    });
    setActiveFarmer(null);
    setAmount('');
    setRemarks('');
    load();
  };

  return (
    <div>
      <div className="card">
        <div className="card-title">{t.navBilling}</div>
        <div className="form-grid" style={{ alignItems: 'end' }}>
          <div className="field">
            <label>{t.fromDate}</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="field">
            <label>{t.toDate}</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div>
            <button className="btn btn-primary" onClick={load}>
              {t.generateBilling}
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.farmerCode}</th>
                <th>{t.farmerName}</th>
                <th>{t.litres}</th>
                <th>{t.fat} / {t.snf}</th>
                <th>{t.grossAmount}</th>
                <th>{t.deductions}</th>
                <th>{t.payoutsMade}</th>
                <th>{t.netPayable}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.farmer_id}>
                  <td><strong>{r.farmer_code}</strong></td>
                  <td>{r.farmer_name}</td>
                  <td>{r.total_litres.toFixed(2)} L</td>
                  <td>{r.avg_fat.toFixed(1)}% / {r.avg_snf.toFixed(1)}%</td>
                  <td>₹ {r.gross_milk_amount.toFixed(2)}</td>
                  <td>₹ {r.deductions_and_advances.toFixed(2)}</td>
                  <td>₹ {r.payouts_made.toFixed(2)}</td>
                  <td><strong>₹ {r.net_payable.toFixed(2)}</strong></td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setActiveFarmer(r);
                        setAmount(String(Math.max(0, r.net_payable)));
                      }}
                    >
                      <IndianRupee size={14} /> {t.recordPayout}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {activeFarmer && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3 style={{ marginTop: 0 }}>
              {activeFarmer.farmer_name} (#{activeFarmer.farmer_code})
            </h3>
            <form onSubmit={handleTx}>
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Transaction Type</label>
                <select value={txType} onChange={(e) => setTxType(e.target.value as any)}>
                  <option value="payout">Payout (Payment to Farmer)</option>
                  <option value="feed_deduction">Cattle Feed Deduction</option>
                  <option value="advance">Cash Advance</option>
                  <option value="bonus">Bonus</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Amount (₹)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Remarks</label>
                <input value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              </div>
              <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setActiveFarmer(null)}>
                  {t.cancel}
                </button>
                <button type="submit" className="btn btn-primary">
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
