import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { GENRES, LANGUAGES, RATINGS } from "../api.js";
import { useSession } from "../Session.jsx";
import { ContentCard, Empty, Pagination, Spinner } from "../components/ui.jsx";

const YEARS = Array.from({ length: 15 }, (_, i) => new Date().getFullYear() - i);

export default function Browse() {
  const { profile } = useSession();
  const [params, setParams] = useSearchParams();
  const [res, setRes] = useState(null);
  const get = (k) => params.get(k) || "";

  // Filters live in the URL so pages are shareable and back/forward work.
  const set = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    if (k !== "page") next.delete("page");
    setParams(next);
  };

  const query = params.toString();
  useEffect(() => {
    let live = true;
    setRes(null);
    api.get(`/content?${query}`).then((r) => live && setRes(r.data)).catch(() => live && setRes({ items: [], pages: 1, total: 0 }));
    return () => { live = false; };
  }, [query, profile?._id]);

  const select = (k, label, options) => (
    <select key={k} className="input w-auto" value={get(k)} onChange={(e) => set(k, e.target.value)} aria-label={label}>
      <option value="">{label}</option>
      {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}
    </select>
  );

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">
        {get("q") ? `Results for “${get("q")}”` : get("type") === "movie" ? "Movies" : get("type") === "series" ? "Series" : "Browse all"}
      </h1>
      <div className="mb-6 flex flex-wrap gap-2">
        {select("type", "All types", [["movie", "Movies"], ["series", "Series"]])}
        {select("genre", "Genre", GENRES)}
        {select("language", "Language", LANGUAGES)}
        {select("year", "Year", YEARS.map(String))}
        {select("rating", "Age rating", RATINGS)}
        {select("minRating", "Min rating", [["4", "4★ & up"], ["3", "3★ & up"]])}
        {select("sort", "Newest first", [["rating", "Top rated"], ["popular", "Most popular"], ["title", "A–Z"]])}
        {params.size > 0 && <button className="btn-ghost" onClick={() => setParams({})}>Clear</button>}
      </div>
      {!res ? <Spinner /> : res.items.length === 0 ? <Empty>No titles match your filters.</Empty> : (
        <>
          <p className="mb-3 text-sm text-zinc-400">{res.total} title{res.total === 1 ? "" : "s"}</p>
          <div className="stagger grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {res.items.map((it, i) => <div key={it._id} style={{ "--i": Math.min(i, 12) }}><ContentCard item={it} /></div>)}
          </div>
          <Pagination page={res.page} pages={res.pages} onChange={(p) => { set("page", String(p)); window.scrollTo(0, 0); }} />
        </>
      )}
    </>
  );
}
