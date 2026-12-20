import { useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../api/client';
import type { DairySettings, Language } from '../types';

interface Props {
  settings: DairySettings | null;
  t: Record<string, string>;
  onUpdated: (s: DairySettings) => void;
}

export function SettingsView({ settings, t, onUpdated }: Props) {
  const [form, setForm] = useState<DairySettings | null>(settings);
  const [saved, setSaved] = useState(false);

  if (!form) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await api.updateSettings(form);
    onUpdated(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="card">
      <div className="card-title">{t.navSettings}</div>
      <form onSubmit={handleSave}>
        <div className="form-grid">
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>{t.dairyName}</label>
            <input
              value={form.dairy_name}
              onChange={(e) => setForm({ ...form, dairy_name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>{t.dairyCode}</label>
            <input
              value={form.dairy_code}
              onChange={(e) => setForm({ ...form, dairy_code: e.target.value })}
            />
          </div>
          <div className="field">
            <label>{t.phone}</label>
            <input
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>{t.address}</label>
            <input
              value={form.address || ''}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="field">
            <label>{t.defaultLang}</label>
            <select
              value={form.default_language}
              onChange={(e) => setForm({ ...form, default_language: e.target.value as Language })}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="gu">ગુજરાતી (Gujarati)</option>
            </select>
          </div>
          <div className="field">
            <label>{t.scalePort}</label>
            <input
              value={form.scale_port || ''}
              onChange={(e) => setForm({ ...form, scale_port: e.target.value })}
            />
          </div>
          <div className="field">
            <label>{t.analyzerPort}</label>
            <input
              value={form.analyzer_port || ''}
              onChange={(e) => setForm({ ...form, analyzer_port: e.target.value })}
            />
          </div>
        </div>
        <div className="btn-row" style={{ marginTop: 16 }}>
          <button type="submit" className="btn btn-primary">
            <Save size={16} /> {t.save}
          </button>
          {saved && <span className="pill pill-green">Settings saved!</span>}
        </div>
      </form>
    </div>
  );
}
