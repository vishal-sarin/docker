import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type { Farmer, MilkType } from '../types';

interface Props {
  farmers: Farmer[];
  t: Record<string, string>;
  onRefresh: () => void;
}

export function FarmersView({ farmers, t, onRefresh }: Props) {
  const [search, setSearch] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [milkType, setMilkType] = useState<MilkType>('cow');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [error, setError] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createFarmer({
        code,
        name,
        phone,
        village,
        default_milk_type: milkType,
        bank_name: bankName,
        account_number: accountNumber,
        ifsc_code: ifscCode,
        opening_balance: 0,
        is_active: true,
      });
      setCode('');
      setName('');
      setPhone('');
      setVillage('');
      setBankName('');
      setAccountNumber('');
      setIfscCode('');
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filtered = farmers.filter((f) => {
    const q = search.toLowerCase();
    return (
      f.code.toLowerCase().includes(q) ||
      f.name.toLowerCase().includes(q) ||
      (f.village || '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="card">
        <div className="card-title">{t.addFarmer}</div>
        {error && <p style={{ color: '#dc2626', marginTop: 0 }}>{error}</p>}
        <form onSubmit={handleAdd}>
          <div className="form-grid">
            <div className="field">
              <label>{t.farmerCode}</label>
              <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. 106" />
            </div>
            <div className="field">
              <label>{t.farmerName}</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.phone}</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.village}</label>
              <input value={village} onChange={(e) => setVillage(e.target.value)} />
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
              <label>{t.bankName}</label>
              <input value={bankName} onChange={(e) => setBankName(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.accountNo}</label>
              <input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
            </div>
            <div className="field">
              <label>{t.ifsc}</label>
              <input value={ifscCode} onChange={(e) => setIfscCode(e.target.value)} />
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> {t.addFarmer}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-title">
          <span>{t.navFarmers} ({filtered.length})</span>
          <input
            type="text"
            placeholder={t.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: '7px 12px', borderRadius: 7, border: '1px solid var(--border)' }}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.farmerCode}</th>
                <th>{t.farmerName}</th>
                <th>{t.phone}</th>
                <th>{t.village}</th>
                <th>{t.milkType}</th>
                <th>{t.bankName}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((f) => (
                <tr key={f.id}>
                  <td><strong>{f.code}</strong></td>
                  <td>{f.name}</td>
                  <td>{f.phone || '-'}</td>
                  <td>{f.village || '-'}</td>
                  <td>{t[f.default_milk_type] || f.default_milk_type}</td>
                  <td>{f.bank_name ? `${f.bank_name} (${f.account_number})` : '-'}</td>
                  <td>
                    <button
                      className="btn btn-danger"
                      onClick={async () => {
                        await api.deleteFarmer(f.id);
                        onRefresh();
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
