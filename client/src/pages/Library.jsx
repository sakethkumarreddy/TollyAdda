import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg, fmtDate } from "../api.js";
import { useSession } from "../Session.jsx";
import { ContentCard, Empty, Spinner } from "../components/ui.jsx";

export function Watchlist() {
  const { profile } = useSession();
  const [items, setItems] = useState(null);
  useEffect(() => {
    setItems(null);
    api.get("/watchlist").then((r) => setItems(r.data)).catch(() => setItems([]));
  }, [profile?._id]);

  if (!items) return <Spinner />;
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">My List <span className="text-base font-normal text-zinc-400">· {profile?.name}</span></h1>
      {items.length === 0 ? <Empty>Your list is empty. Add titles from their detail page.</Empty> : (
        <div className="stagger grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {items.map((it, i) => <div key={it._id} style={{ "--i": Math.min(i, 12) }}><ContentCard item={it} /></div>)}
        </div>
      )}
    </>
  );
}

export function History() {
  const { profile, notify } = useSession();
  const [rows, setRows] = useState(null);
  useEffect(() => {
    setRows(null);
    api.get("/history").then((r) => setRows(r.data)).catch(() => setRows([]));
  }, [profile?._id]);

  const remove = async (id) => {
    try { await api.delete(`/history/${id}`); setRows(rows.filter((r) => r._id !== id)); } catch (e) { notify(errMsg(e), "err"); }
  };
  const clear = async () => {
    if (!confirm("Clear all viewing history for this profile?")) return;
    try { await api.delete("/history"); setRows([]); } catch (e) { notify(errMsg(e), "err"); }
  };

  if (!rows) return <Spinner />;
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Viewing history <span className="text-base font-normal text-zinc-400">· {profile?.name}</span></h1>
        {rows.length > 0 && <button className="btn-ghost" onClick={clear}>Clear all</button>}
      </div>
      {rows.length === 0 ? <Empty>Nothing watched yet.</Empty> : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r._id} className="card flex items-center gap-4 p-3">
              <img src={r.content.poster} alt="" className="h-20 w-14 rounded object-cover" />
              <div className="min-w-0 flex-1">
                <Link to={`/title/${r.content._id}`} className="block truncate font-medium hover:text-red-400">{r.content.title}</Link>
                <p className="text-xs text-zinc-400">{r.season ? `Season ${r.season}, Episode ${r.episode} · ` : ""}Watched {fmtDate(r.watchedAt)}</p>
              </div>
              <button className="btn-ghost py-1" onClick={() => remove(r._id)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
