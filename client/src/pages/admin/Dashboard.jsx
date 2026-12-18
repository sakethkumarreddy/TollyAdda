import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { money } from "../../api.js";
import { CountUp, Spinner } from "../../components/ui.jsx";

export default function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/admin/stats").then((r) => setS(r.data)); }, []);
  if (!s) return <Spinner />;

  const cards = [["Users", s.users], ["Movies", s.movies], ["Series", s.series], ["Active subscriptions", s.activeSubs], ["Reviews", s.reviews], ["Total revenue", s.revenue, money]];
  const max = Math.max(1, ...s.monthly.map((m) => m.total));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link to="/admin/releases" className="btn">🚀 Publish a new release</Link>
      </div>
      <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map(([label, value, fmt], i) => (
          <div key={label} style={{ "--i": i }} className="card lift p-4"><p className="text-xs text-zinc-400">{label}</p><p className="mt-1 text-2xl font-bold"><CountUp value={value} format={fmt} /></p></div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card anim-fade-up p-5 lg:col-span-1">
          <h2 className="mb-4 font-semibold">Revenue (last 6 months)</h2>
          {s.monthly.length === 0 ? <p className="text-sm text-zinc-400">No payments yet.</p> : (
            <div className="flex h-40 items-end gap-3">
              {s.monthly.map((m) => (
                <div key={m.month} className="flex flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[10px] text-zinc-400">{money(m.total)}</span>
                  <div className="anim-bar w-full rounded-t bg-red-600" style={{ height: `${Math.max(4, (m.total / max) * 100)}%` }} />
                  <span className="text-[10px] text-zinc-500">{m.month.slice(5)}/{m.month.slice(2, 4)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <List title="Top rated" rows={s.topRated} right={(r) => `★ ${r.avgRating} (${r.ratingCount})`} />
        <List title="Most viewed" rows={s.mostViewed} right={(r) => `${r.views} views`} />
      </div>
    </>
  );
}

const List = ({ title, rows, right }) => (
  <section className="card anim-fade-up p-5">
    <h2 className="mb-3 font-semibold">{title}</h2>
    {rows.length === 0 ? <p className="text-sm text-zinc-400">Nothing yet.</p> : (
      <ol className="space-y-2 text-sm">
        {rows.map((r, i) => <li key={r._id} className="flex justify-between gap-2"><span className="truncate"><span className="mr-2 text-zinc-500">{i + 1}.</span>{r.title}</span><span className="shrink-0 text-zinc-400">{right(r)}</span></li>)}
      </ol>
    )}
  </section>
);
