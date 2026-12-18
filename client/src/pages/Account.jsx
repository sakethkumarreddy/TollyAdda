import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg, fmtDate, money } from "../api.js";
import { useSession } from "../Session.jsx";
import { Avatar, Spinner } from "../components/ui.jsx";

export default function Account() {
  const { user, profiles, refreshMe, notify } = useSession();
  const [info, setInfo] = useState(null);

  const load = () => api.get("/subscription").then((r) => setInfo(r.data));
  useEffect(() => { load(); }, []);

  const cancel = async () => {
    if (!confirm("Cancel your subscription? Premium access ends immediately.")) return;
    try {
      await api.post("/subscription/cancel");
      await Promise.all([refreshMe(), load()]);
      notify("Subscription cancelled");
    } catch (e) { notify(errMsg(e), "err"); }
  };

  if (!info) return <Spinner />;
  const sub = info.subscription;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Account</h1>
      <section className="card p-5">
        <p className="text-lg font-semibold">{user.name}</p>
        <p className="text-sm text-zinc-400">{user.email}</p>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">Subscription</h2>
        {sub ? (
          <>
            <p><b>{sub.plan?.name}</b> plan · active until {fmtDate(sub.endDate)}</p>
            <div className="mt-3 flex gap-2"><Link to="/plans" className="btn-ghost">Change plan</Link><button className="btn-ghost text-red-400" onClick={cancel}>Cancel</button></div>
          </>
        ) : (
          <><p className="text-zinc-400">You're on the free tier.</p><Link to="/plans" className="btn mt-3">See plans</Link></>
        )}
      </section>

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Profiles</h2><Link to="/profiles" className="text-sm text-red-400">Manage</Link></div>
        <div className="flex flex-wrap gap-4">{profiles.map((p) => <div key={p._id} className="text-center text-xs"><Avatar profile={p} size={48} /><p className="mt-1 max-w-16 truncate">{p.name}</p></div>)}</div>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">Payment history</h2>
        {info.payments.length === 0 ? <p className="text-sm text-zinc-400">No payments yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-zinc-400"><tr><th className="pb-2">Date</th><th>Plan</th><th>Coupon</th><th className="text-right">Amount</th></tr></thead>
            <tbody>{info.payments.map((p) => (
              <tr key={p._id} className="border-t border-zinc-800"><td className="py-2">{fmtDate(p.createdAt)}</td><td>{p.plan?.name}</td><td>{p.couponCode || "—"}</td><td className="text-right">{money(p.amount)}</td></tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
