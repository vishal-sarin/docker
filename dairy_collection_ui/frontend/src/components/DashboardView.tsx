import { Droplets, IndianRupee, Printer, Users } from 'lucide-react';
import type { CollectionEntry, DashboardData } from '../types';

interface Props {
  data: DashboardData | null;
  t: Record<string, string>;
  onPrintSlip: (entry: CollectionEntry) => void;
}

export function DashboardView({ data, t, onPrintSlip }: Props) {
  if (!data) return <div className="card">Loading...</div>;

  return (
    <div>
      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">{t.totalMilk}</div>
          <div className="stat-value">
            <Droplets size={20} style={{ verticalAlign: 'middle', color: '#0f766e' }} />{' '}
            {data.total_litres.toFixed(2)} L
          </div>
          <div className="stat-sub">
            {t.morning}: {data.morning_litres.toFixed(1)} L | {t.evening}: {data.evening_litres.toFixed(1)} L
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">{t.totalPayable}</div>
          <div className="stat-value">
            <IndianRupee size={20} style={{ verticalAlign: 'middle', color: '#0f766e' }} />{' '}
            {data.total_amount.toFixed(2)}
          </div>
          <div className="stat-sub">
            {t.cow}: {data.cow_litres.toFixed(1)} L | {t.buffalo}: {data.buffalo_litres.toFixed(1)} L
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">{t.avgFatSnf}</div>
          <div className="stat-value">
            {data.avg_fat.toFixed(2)}% / {data.avg_snf.toFixed(2)}%
          </div>
          <div className="stat-sub">{data.collection_count} entries today</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">{t.activeFarmers}</div>
          <div className="stat-value">
            <Users size={20} style={{ verticalAlign: 'middle', color: '#0f766e' }} />{' '}
            {data.active_farmers}
          </div>
          <div className="stat-sub">
            {t.localSalesToday}: {data.local_sales_litres.toFixed(1)} L (₹{data.local_sales_amount.toFixed(0)})
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>{t.recentCollections}</span>
          <span className="pill pill-green">{data.date}</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.shift}</th>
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
              {data.recent_collections.length === 0 ? (
                <tr>
                  <td colSpan={10}>{t.noRecords}</td>
                </tr>
              ) : (
                data.recent_collections.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className={`pill ${c.shift === 'morning' ? 'pill-amber' : 'pill-blue'}`}>
                        {t[c.shift] || c.shift}
                      </span>
                    </td>
                    <td><strong>{c.farmer_code}</strong></td>
                    <td>{c.farmer_name}</td>
                    <td>{t[c.milk_type] || c.milk_type}</td>
                    <td>{c.litres.toFixed(2)}</td>
                    <td>{c.fat.toFixed(1)}</td>
                    <td>{c.snf.toFixed(2)}</td>
                    <td>₹ {c.rate_per_litre.toFixed(2)}</td>
                    <td><strong>₹ {c.total_amount.toFixed(2)}</strong></td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => onPrintSlip(c)}>
                        <Printer size={14} />
                      </button>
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
