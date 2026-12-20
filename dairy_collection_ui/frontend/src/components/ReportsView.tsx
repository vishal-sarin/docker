import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../api/client';

interface Props {
  t: Record<string, string>;
}

export function ReportsView({ t }: Props) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const [fromDate, setFromDate] = useState(weekAgo);
  const [toDate, setToDate] = useState(todayStr);
  const [report, setReport] = useState<Awaited<ReturnType<typeof api.getPeriodReport>> | null>(null);

  const load = async () => {
    const data = await api.getPeriodReport(fromDate, toDate);
    setReport(data);
  };

  useEffect(() => {
    load();
  }, []);

  const exportCsv = () => {
    if (!report) return;
    const header = 'Date,Morning(L),Evening(L),Total(L),Purchase(INR),Sales(L),Sales(INR)\n';
    const lines = report.daily_breakdown.map(
      (r) =>
        `${r.date},${r.morning_litres},${r.evening_litres},${r.total_litres},${r.purchase_amount},${r.sales_litres},${r.sales_amount}`
    );
    const blob = new Blob([header + lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `amcs-report-${fromDate}-to-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="card">
        <div className="card-title">
          <span>{t.navReports}</span>
          <button className="btn btn-secondary btn-sm" onClick={exportCsv}>
            <Download size={15} /> {t.exportCsv}
          </button>
        </div>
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

      {report && (
        <>
          <div className="grid-4">
            <div className="stat-card">
              <div className="stat-label">Purchase Milk</div>
              <div className="stat-value">{report.total_purchase_litres.toFixed(2)} L</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Purchase Amount</div>
              <div className="stat-value">₹ {report.total_purchase_amount.toFixed(2)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Local Sales Milk</div>
              <div className="stat-value">{report.total_sales_litres.toFixed(2)} L</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Local Sales Revenue</div>
              <div className="stat-value">₹ {report.total_sales_amount.toFixed(2)}</div>
            </div>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t.date}</th>
                    <th>{t.morning} (L)</th>
                    <th>{t.evening} (L)</th>
                    <th>Total (L)</th>
                    <th>Purchase (₹)</th>
                    <th>Sales (L)</th>
                    <th>Sales (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {report.daily_breakdown.map((r) => (
                    <tr key={r.date}>
                      <td><strong>{r.date}</strong></td>
                      <td>{r.morning_litres.toFixed(2)}</td>
                      <td>{r.evening_litres.toFixed(2)}</td>
                      <td><strong>{r.total_litres.toFixed(2)}</strong></td>
                      <td>₹ {r.purchase_amount.toFixed(2)}</td>
                      <td>{r.sales_litres.toFixed(2)}</td>
                      <td>₹ {r.sales_amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
