import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errMsg, fmtDate, money } from "../api.js";
import { useSession } from "../Session.jsx";
import { Modal, Spinner } from "../components/ui.jsx";

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load the payment window"));
    document.body.appendChild(s);
  });

export default function Plans() {
  const { user, subscription, refreshMe, notify } = useSession();
  const nav = useNavigate();
  const [plans, setPlans] = useState(null);
  const [plan, setPlan] = useState(null); // plan being purchased
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get("/plans").then((r) => setPlans(r.data)); }, []);

  const open = (p) => {
    if (!user) return nav("/login");
    setPlan(p); setCode(""); setApplied(null);
  };

  const apply = async () => {
    try {
      const { data } = await api.post("/coupons/validate", { planId: plan._id, code });
      setApplied(data);
      notify(`Coupon applied: you save ${money(data.discount)}`);
    } catch (e) {
      setApplied(null);
      notify(errMsg(e), "err");
    }
  };

  const done = async () => {
    await refreshMe();
    notify("Subscription activated. Enjoy!");
    setPlan(null);
    nav("/account");
  };

  const pay = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/payments/create-order", { planId: plan._id, couponCode: applied?.code });
      if (data.free) return await done();
      if (data.mode === "mock") {
        await api.post("/payments/verify", { orderId: data.orderId });
        return await done();
      }
      await loadRazorpay();
      new window.Razorpay({
        key: data.keyId,
        order_id: data.orderId,
        amount: Math.round(data.amount * 100),
        currency: data.currency,
        name: "Streamify",
        description: `${plan.name} plan`,
        handler: async (r) => {
          try {
            await api.post("/payments/verify", { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
            await done();
          } catch (e) { notify(errMsg(e), "err"); }
        },
      }).open();
    } catch (e) {
      notify(errMsg(e), "err");
    } finally {
      setBusy(false);
    }
  };

  if (!plans) return <Spinner />;
  const final = applied ? applied.amount : plan?.price;

  return (
    <>
      <h1 className="text-center text-3xl font-bold">Choose your plan</h1>
      <p className="mb-8 mt-2 text-center text-zinc-400">
        {subscription ? <>You're on <b>{subscription.plan?.name}</b> until {fmtDate(subscription.endDate)}.</> : "Unlock premium titles and more profiles."}
      </p>
      <div className="stagger grid gap-5 md:grid-cols-3">
        {plans.map((p, i) => {
          const current = subscription?.plan?._id === p._id;
          return (
            <div key={p._id} className={`card flex flex-col p-6 ${i === 1 ? "border-red-500" : ""}`}>
              <h2 className="text-xl font-bold">{p.name}</h2>
              <p className="mt-2 text-3xl font-extrabold">{money(p.price)}<span className="text-sm font-normal text-zinc-400"> / {p.durationDays} days</span></p>
              <ul className="my-5 flex-1 space-y-2 text-sm text-zinc-300">
                {p.features.map((f) => <li key={f}>✓ {f}</li>)}
              </ul>
              <button className="btn" onClick={() => open(p)}>{current ? "Renew" : subscription ? "Switch to this plan" : "Subscribe"}</button>
            </div>
          );
        })}
      </div>
      {plans.length === 0 && <p className="py-10 text-center text-zinc-400">No plans available yet.</p>}

      {plan && (
        <Modal onClose={() => setPlan(null)}>
          <h2 className="text-lg font-semibold">Checkout · {plan.name}</h2>
          <div className="mt-4 flex gap-2">
            <input className="input" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            <button className="btn-ghost" onClick={apply} disabled={!code}>Apply</button>
          </div>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-zinc-400">Plan price</dt><dd>{money(plan.price)}</dd></div>
            {applied && <div className="flex justify-between text-emerald-400"><dt>Discount ({applied.code})</dt><dd>− {money(applied.discount)}</dd></div>}
            <div className="flex justify-between border-t border-zinc-800 pt-2 text-base font-bold"><dt>Total</dt><dd>{money(final)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-zinc-500">Subscribing replaces any current plan. The final amount is verified on the server.</p>
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setPlan(null)}>Cancel</button>
            <button className="btn" onClick={pay} disabled={busy}>{busy ? "Processing…" : final === 0 ? "Activate free" : `Pay ${money(final)}`}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
