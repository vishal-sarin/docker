import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../api/client';
import type { MilkType, RateConfig } from '../types';

interface Props {
  t: Record<string, string>;
}

export function RateChartView({ t }: Props) {
  const [configs, setConfigs] = useState<RateConfig[]>([]);
  const [selectedType, setSelectedType] = useState<MilkType>('cow');
  const [savedMsg, setSavedMsg] = useState('');

  const load = async () => {
    const list = await api.getRateConfigs();
    setConfigs(list);
  };

  useEffect(() => {
    load();
  }, []);

  const current = configs.find((c) => c.milk_type === selectedType);

  const updateField = (field: keyof RateConfig, value: string | number) => {
    setConfigs((prev) =>
      prev.map((c) => (c.milk_type === selectedType ? { ...c, [field]: value } : c))
    );
  };

  const handleSave = async () => {
    if (!current) return;
    await api.updateRateConfig(selectedType, {
      pricing_mode: current.pricing_mode,
      fat_rate_per_kg: Number(current.fat_rate_per_kg),
      snf_rate_per_kg: Number(current.snf_rate_per_kg),
      fat_point_rate: Number(current.fat_point_rate),
      min_fat: Number(current.min_fat),
      max_fat: Number(current.max_fat),
      min_snf: Number(current.min_snf),
      max_snf: Number(current.max_snf),
    });
    setSavedMsg('Saved!');
    setTimeout(() => setSavedMsg(''), 2000);
  };

  const fatSteps = [3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5];
  const snfSteps = [7.8, 8.0, 8.2, 8.5, 8.8, 9.0, 9.2];

  const previewRate = (f: number, s: number) => {
    if (!current) return 0;
    if (current.pricing_mode === 'fat_only') {
      return f * Number(current.fat_point_rate);
    }
    return (f * Number(current.fat_rate_per_kg)) / 100 + (s * Number(current.snf_rate_per_kg)) / 100;
  };

  return (
    <div>
      <div className="card">
        <div className="card-title">
          <span>{t.navRates}</span>
          <div className="btn-row">
            {(['cow', 'buffalo', 'mix'] as MilkType[]).map((m) => (
              <button
                key={m}
                className={`btn btn-sm ${selectedType === m ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSelectedType(m)}
              >
                {t[m]}
              </button>
            ))}
          </div>
        </div>

        {current && (
          <>
            <div className="form-grid">
              <div className="field">
                <label>{t.pricingMode}</label>
                <select
                  value={current.pricing_mode}
                  onChange={(e) => updateField('pricing_mode', e.target.value)}
                >
                  <option value="fat_snf">{t.fatSnfMode}</option>
                  <option value="fat_only">{t.fatOnlyMode}</option>
                  <option value="matrix">{t.matrixMode}</option>
                </select>
              </div>
              <div className="field">
                <label>{t.fatRateKg}</label>
                <input
                  type="number"
                  step="1"
                  value={current.fat_rate_per_kg}
                  onChange={(e) => updateField('fat_rate_per_kg', e.target.value)}
                />
              </div>
              <div className="field">
                <label>{t.snfRateKg}</label>
                <input
                  type="number"
                  step="1"
                  value={current.snf_rate_per_kg}
                  onChange={(e) => updateField('snf_rate_per_kg', e.target.value)}
                />
              </div>
              <div className="field">
                <label>{t.fatPointRate}</label>
                <input
                  type="number"
                  step="0.1"
                  value={current.fat_point_rate}
                  onChange={(e) => updateField('fat_point_rate', e.target.value)}
                />
              </div>
            </div>
            <div className="btn-row" style={{ marginTop: 14 }}>
              <button className="btn btn-primary" onClick={handleSave}>
                <Save size={16} /> {t.save}
              </button>
              {savedMsg && <span className="pill pill-green">{savedMsg}</span>}
            </div>
          </>
        )}
      </div>

      <div className="card">
        <div className="card-title">
          <span>{t.rateMatrixPreview} ({t[selectedType]})</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.fat} \ {t.snf}</th>
                {snfSteps.map((s) => (
                  <th key={s}>{s.toFixed(1)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fatSteps.map((f) => (
                <tr key={f}>
                  <td><strong>{f.toFixed(1)}%</strong></td>
                  {snfSteps.map((s) => (
                    <td key={s}>₹ {previewRate(f, s).toFixed(2)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
