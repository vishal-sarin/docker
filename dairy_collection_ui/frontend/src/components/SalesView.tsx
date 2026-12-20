import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type { LocalSale, MilkType, ShiftType } from '../types';

interface Props {
  t: Record<string, string>;
}

export function SalesView({ t }: Props) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [sales, setSales] = useState<LocalSale[]>([]);
  const [saleDate, setSaleDate] = useState(todayStr);
  const [shift, setShift] = useState<ShiftType>('morning');
  const [customerName, setCustomerName] = useState('');
  const [milkType, setMilkType] = useState<MilkType>('cow');
  const [litres, setLitres] = useState('5');
  const [ratePerLitre, setRatePerLitre] = useState('52');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'credit'>('paid');

  const load = async () => {
    const rows = await api.getLocalSales();
    setSales(rows);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createLocalSale({
      sale_date: saleDate,
      shift,
      customer_name: customerName,
      milk_type: milkType,
      litres: parseFloat(litres),
      rate_per_litre: parseFloat(ratePerLitre),
      payment_status: paymentStatus,
    });
    setCustomerName('');
    load();
  };

  return (
    <div>
      <div className="card">
        <div className="card-title">{t.recordSale}</div>
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <div className="field">
              <label>{t.date}</label>
              <input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.shift}</label>
              <select value={shift} onChange={(e) => setShift(e.target.value as ShiftType)}>
                <option value="morning">{t.morning}</option>
                <option value="evening">{t.evening}</option>
              </select>
            </div>
            <div className="field">
              <label>{t.customerName}</label>
              <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.milkType}</label>
              <select value={milkType} onChange={(e) => setMilkType(e.target.value as MilkType)}>
                <option value="cow">{t.cow}</option>
                <option value="buffalo">{t.buffalo}</option>
                <option value="mix">{t.mix}</option>
              </select>
            </div>
            <div className="field">
              <label>{t.litres}</label>
              <input type="number" step="0.1" value={litres} onChange={(e) => setLitres(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.ratePerLitre}</label>
              <input type="number" step="0.5" value={ratePerLitre} onChange={(e) => setRatePerLitre(e.target.value)} />
            </div>
            <div className="field">
              <label>Status</label>
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as 'paid' | 'credit')}>
                <option value="paid">{t.paid}</option>
                <option value="credit">{t.credit}</option>
              </select>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> {t.recordSale}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-title">{t.navSales}</div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.date}</th>
                <th>{t.shift}</th>
                <th>{t.customerName}</th>
                <th>{t.milkType}</th>
                <th>{t.litres}</th>
                <th>{t.ratePerLitre}</th>
                <th>{t.totalAmount}</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id}>
                  <td>{s.sale_date}</td>
                  <td>{t[s.shift] || s.shift}</td>
                  <td><strong>{s.customer_name}</strong></td>
                  <td>{t[s.milk_type] || s.milk_type}</td>
                  <td>{s.litres.toFixed(2)}</td>
                  <td>₹ {s.rate_per_litre.toFixed(2)}</td>
                  <td><strong>₹ {s.total_amount.toFixed(2)}</strong></td>
                  <td>
                    <span className={`pill ${s.payment_status === 'paid' ? 'pill-green' : 'pill-amber'}`}>
                      {t[s.payment_status] || s.payment_status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-danger"
                      onClick={async () => {
                        await api.deleteLocalSale(s.id);
                        load();
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
