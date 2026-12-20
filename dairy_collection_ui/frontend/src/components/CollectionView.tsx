import { useEffect, useState } from 'react';
import { Cpu, Printer, Save, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type { CollectionEntry, Farmer, MilkType, ShiftType } from '../types';

interface Props {
  farmers: Farmer[];
  t: Record<string, string>;
  onSaved: (entry: CollectionEntry, printAfter: boolean) => void;
}

export function CollectionView({ farmers, t, onSaved }: Props) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [collectionDate, setCollectionDate] = useState(todayStr);
  const [shift, setShift] = useState<ShiftType>(new Date().getHours() < 14 ? 'morning' : 'evening');
  const [farmerId, setFarmerId] = useState<number>(farmers[0]?.id || 0);
  const [milkType, setMilkType] = useState<MilkType>('cow');
  const [litres, setLitres] = useState<string>('12.5');
  const [fat, setFat] = useState<string>('4.4');
  const [clr, setClr] = useState<string>('28.0');
  const [snf, setSnf] = useState<string>('8.28');
  const [entryMode, setEntryMode] = useState<'manual' | 'auto_hardware'>('manual');
  const [calcRate, setCalcRate] = useState<number>(0);
  const [calcTotal, setCalcTotal] = useState<number>(0);
  const [entries, setEntries] = useState<CollectionEntry[]>([]);
  const [saving, setSaving] = useState(false);

  const loadShiftEntries = async () => {
    const rows = await api.getCollections({ date: collectionDate, shift });
    setEntries(rows);
  };

  useEffect(() => {
    loadShiftEntries();
  }, [collectionDate, shift]);

  useEffect(() => {
    if (!farmerId && farmers.length > 0) {
      setFarmerId(farmers[0].id);
      setMilkType(farmers[0].default_milk_type);
    }
  }, [farmers]);

  useEffect(() => {
    const l = parseFloat(litres);
    const f = parseFloat(fat);
    const s = parseFloat(snf);
    if (l > 0 && f > 0 && s > 0) {
      api
        .calculateRate({ milk_type: milkType, fat: f, snf: s, litres: l })
        .then((res) => {
          setCalcRate(res.rate_per_litre);
          setCalcTotal(res.total_amount);
        })
        .catch(() => {});
    }
  }, [milkType, litres, fat, snf]);

  const handleClrChange = (val: string) => {
    setClr(val);
    const c = parseFloat(val);
    const f = parseFloat(fat);
    if (!isNaN(c) && !isNaN(f)) {
      const computed = (c * 0.25 + f * 0.21 + 0.36).toFixed(2);
      setSnf(computed);
    }
  };

  const handleFarmerSelect = (id: number) => {
    setFarmerId(id);
    const found = farmers.find((f) => f.id === id);
    if (found) setMilkType(found.default_milk_type);
  };

  const simulateHardwareRead = () => {
    const isBuff = milkType === 'buffalo';
    const simLitres = (8 + Math.random() * 18).toFixed(2);
    const simFat = (isBuff ? 6.2 + Math.random() * 1.4 : 3.8 + Math.random() * 1.1).toFixed(1);
    const simClr = (27.5 + Math.random() * 2.0).toFixed(1);
    const simSnf = (parseFloat(simClr) * 0.25 + parseFloat(simFat) * 0.21 + 0.36).toFixed(2);
    setLitres(simLitres);
    setFat(simFat);
    setClr(simClr);
    setSnf(simSnf);
    setEntryMode('auto_hardware');
  };

  const handleSubmit = async (printAfter: boolean) => {
    if (!farmerId) return;
    setSaving(true);
    try {
      const created = await api.createCollection({
        collection_date: collectionDate,
        shift,
        farmer_id: farmerId,
        milk_type: milkType,
        litres: parseFloat(litres),
        fat: parseFloat(fat),
        snf: parseFloat(snf),
        clr: clr ? parseFloat(clr) : null,
        entry_mode: entryMode,
      });
      await loadShiftEntries();
      onSaved(created, printAfter);
      setEntryMode('manual');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteCollection(id);
    loadShiftEntries();
  };

  return (
    <div>
      <div className="card">
        <div className="card-title">
          <span>{t.navCollection}</span>
          <div className="btn-row">
            <span className="pill pill-green">
              <Cpu size={14} /> {t.hardwareConnected}
            </span>
            <button type="button" className="btn btn-accent btn-sm" onClick={simulateHardwareRead}>
              <Cpu size={15} /> {t.readHardware}
            </button>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>{t.date}</label>
            <input
              type="date"
              value={collectionDate}
              onChange={(e) => setCollectionDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label>{t.shift}</label>
            <select value={shift} onChange={(e) => setShift(e.target.value as ShiftType)}>
              <option value="morning">{t.morning}</option>
              <option value="evening">{t.evening}</option>
            </select>
          </div>

          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>{t.farmerName}</label>
            <select
              value={farmerId}
              onChange={(e) => handleFarmerSelect(Number(e.target.value))}
            >
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  [{f.code}] {f.name} {f.village ? `(${f.village})` : ''}
                </option>
              ))}
            </select>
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
            <input
              type="number"
              step="0.01"
              value={litres}
              onChange={(e) => setLitres(e.target.value)}
            />
          </div>

          <div className="field">
            <label>{t.fat}</label>
            <input
              type="number"
              step="0.1"
              value={fat}
              onChange={(e) => setFat(e.target.value)}
            />
          </div>

          <div className="field">
            <label>{t.clr}</label>
            <input
              type="number"
              step="0.1"
              value={clr}
              onChange={(e) => handleClrChange(e.target.value)}
            />
          </div>

          <div className="field">
            <label>{t.snf}</label>
            <input
              type="number"
              step="0.01"
              value={snf}
              onChange={(e) => setSnf(e.target.value)}
            />
          </div>
        </div>

        <div className="rate-banner">
          <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
            <div>
              <div className="stat-label">{t.ratePerLitre}</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f766e' }}>
                ₹ {calcRate.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="stat-label">{t.totalAmount}</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#14241b' }}>
                ₹ {calcTotal.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="btn-row">
            <button
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => handleSubmit(false)}
            >
              <Save size={16} /> {t.saveEntry}
            </button>
            <button
              className="btn btn-primary"
              disabled={saving}
              onClick={() => handleSubmit(true)}
            >
              <Printer size={16} /> {t.saveAndPrint}
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>
            {t.shiftCollections} ({collectionDate} — {t[shift]})
          </span>
          <span className="pill pill-blue">{entries.length}</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.farmerCode}</th>
                <th>{t.farmerName}</th>
                <th>{t.milkType}</th>
                <th>{t.litres}</th>
                <th>{t.fat}</th>
                <th>{t.snf}</th>
                <th>{t.ratePerLitre}</th>
                <th>{t.totalAmount}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={9}>{t.noRecords}</td>
                </tr>
              ) : (
                entries.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.farmer_code}</strong></td>
                    <td>{c.farmer_name}</td>
                    <td>{t[c.milk_type] || c.milk_type}</td>
                    <td>{c.litres.toFixed(2)}</td>
                    <td>{c.fat.toFixed(1)}</td>
                    <td>{c.snf.toFixed(2)}</td>
                    <td>₹ {c.rate_per_litre.toFixed(2)}</td>
                    <td><strong>₹ {c.total_amount.toFixed(2)}</strong></td>
                    <td>
                      <div className="btn-row">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSaved(c, true)}
                        >
                          <Printer size={14} />
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDelete(c.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
