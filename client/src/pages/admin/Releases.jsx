import { useCallback, useEffect, useMemo, useState } from "react";
import api, { GENRES, LANGUAGES, RATINGS, errMsg, fmtDate } from "../../api.js";
import { useSession } from "../../Session.jsx";
import { Spinner } from "../../components/ui.jsx";

const today = () => new Date().toISOString().slice(0, 10);
const blank = () => ({
  type: "movie", title: "", description: "", language: "Hindi", genres: [], cast: "", releaseDate: today(), ageRating: "PG-13",
  duration: "", seasonCount: 1, episodesPerSeason: 8, poster: "", backdrop: "", trailerUrl: "", videoUrl: "", isPremium: false, publishNow: true,
});

const Field = ({ label, hint, children, className = "" }) => (
  <label className={`block text-sm ${className}`}>
    <span className="mb-1 block text-zinc-400">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
  </label>
);

export default function Releases() {
  const { notify } = useSession();
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [lists, setLists] = useState(null);
  const [justAdded, setJustAdded] = useState(null);
  const [posterOk, setPosterOk] = useState(true);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const toggleGenre = (g) => setF((s) => ({ ...s, genres: s.genres.includes(g) ? s.genres.filter((x) => x !== g) : [...s.genres, g] }));

  const load = useCallback(() => api.get("/admin/releases").then((r) => setLists(r.data)).catch((e) => notify(errMsg(e), "err")), [notify]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => setPosterOk(true), [f.poster]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        type: f.type, title: f.title.trim(), description: f.description, language: f.language, genres: f.genres,
        cast: f.cast.split(",").map((s) => s.trim()).filter(Boolean), releaseDate: f.releaseDate || undefined,
        ageRating: f.ageRating, poster: f.poster.trim(), backdrop: f.backdrop.trim(), trailerUrl: f.trailerUrl.trim(), videoUrl: f.videoUrl.trim(),
        isPremium: f.isPremium, publishNow: f.publishNow,
      };
      if (f.type === "movie") body.duration = f.duration === "" ? undefined : Number(f.duration);
      else body.seasons = Array.from({ length: Math.max(1, Number(f.seasonCount) || 1) }, (_, s) => ({
        number: s + 1, title: `Season ${s + 1}`,
        episodes: Array.from({ length: Math.max(1, Number(f.episodesPerSeason) || 1) }, (_, i) => ({ number: i + 1, title: `Episode ${i + 1}` })),
      }));
      const { data } = await api.post("/admin/releases", body);
      notify(data.isPublished ? `"${data.title}" is now live` : `"${data.title}" saved as a draft`);
      setJustAdded(data._id);
      setF({ ...blank(), type: f.type, language: f.language });
      load();
    } catch (err) {
      notify(errMsg(err), "err");
    } finally {
      setBusy(false);
    }
  };

  const setPublished = async (item, isPublished) => {
    try {
      await api.patch(`/admin/content/${item._id}/publish`, { isPublished });
      notify(isPublished ? `"${item.title}" is now live` : `"${item.title}" moved to drafts`);
      setJustAdded(isPublished ? item._id : null);
      load();
    } catch (err) {
      notify(errMsg(err), "err");
    }
  };

  const previewYear = useMemo(() => (f.releaseDate ? new Date(f.releaseDate).getUTCFullYear() : ""), [f.releaseDate]);

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-bold">New Releases</h1>
        <p className="text-sm text-zinc-400">Add a newly released movie or series. Published titles appear instantly on the home page under “New on Streamify” with a NEW badge for 14 days.</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <form onSubmit={submit} className="card anim-fade-up space-y-4 p-5">
          <div className="inline-flex rounded-lg border border-zinc-700 p-1 text-sm">
            {["movie", "series"].map((t) => (
              <button key={t} type="button" onClick={() => setF((s) => ({ ...s, type: t }))} className={`rounded-md px-4 py-1.5 capitalize transition duration-200 ${f.type === t ? "bg-red-600 text-white shadow" : "text-zinc-400 hover:text-white"}`}>{t}</button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title *" className="sm:col-span-2"><input className="input" required value={f.title} onChange={set("title")} placeholder="e.g. Pushpa 3" /></Field>
            <Field label="Description" className="sm:col-span-2"><textarea className="input" rows={3} value={f.description} onChange={set("description")} /></Field>
            <Field label="Language"><select className="input" value={f.language} onChange={set("language")}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select></Field>
            <Field label="Age rating"><select className="input" value={f.ageRating} onChange={set("ageRating")}>{RATINGS.map((r) => <option key={r}>{r}</option>)}</select></Field>
            <Field label="Release date"><input className="input" type="date" value={f.releaseDate} onChange={set("releaseDate")} /></Field>
            {f.type === "movie" ? (
              <Field label="Duration (minutes)"><input className="input" type="number" min="1" value={f.duration} onChange={set("duration")} /></Field>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Seasons"><input className="input" type="number" min="1" max="30" value={f.seasonCount} onChange={set("seasonCount")} /></Field>
                <Field label="Episodes / season"><input className="input" type="number" min="1" max="100" value={f.episodesPerSeason} onChange={set("episodesPerSeason")} /></Field>
              </div>
            )}
            <Field label="Cast" hint="Comma separated" className="sm:col-span-2"><input className="input" value={f.cast} onChange={set("cast")} placeholder="Actor one, Actor two" /></Field>
          </div>

          <div>
            <span className="mb-1.5 block text-sm text-zinc-400">Genres</span>
            <div className="flex flex-wrap gap-2">
              {GENRES.map((g) => (
                <button key={g} type="button" onClick={() => toggleGenre(g)} className={`rounded-full border px-3 py-1 text-xs transition duration-200 active:scale-95 ${f.genres.includes(g) ? "border-red-500 bg-red-600/20 text-red-300" : "border-zinc-700 text-zinc-400 hover:border-zinc-500"}`}>{g}</button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Poster image URL"><input className="input" type="url" value={f.poster} onChange={set("poster")} placeholder="https://…" /></Field>
            <Field label="Backdrop image URL"><input className="input" type="url" value={f.backdrop} onChange={set("backdrop")} placeholder="https://…" /></Field>
            <Field label="Trailer URL (YouTube or video)"><input className="input" type="url" value={f.trailerUrl} onChange={set("trailerUrl")} placeholder="https://youtu.be/…" /></Field>
            <Field label="Video URL"><input className="input" type="url" value={f.videoUrl} onChange={set("videoUrl")} placeholder="https://…" /></Field>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.isPremium} onChange={(e) => setF({ ...f, isPremium: e.target.checked })} /> Premium (subscription required)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.publishNow} onChange={(e) => setF({ ...f, publishNow: e.target.checked })} /> Publish immediately</label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-zinc-800 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setF(blank())}>Reset</button>
            <button className="btn" disabled={busy || !f.title.trim()}>{busy ? "Publishing…" : f.publishNow ? "🚀 Publish release" : "Save as draft"}</button>
          </div>
        </form>

        <aside className="xl:sticky xl:top-6 xl:self-start">
          <p className="mb-2 text-xs uppercase tracking-widest text-zinc-500">Live preview</p>
          <div className="card anim-fade-up mx-auto w-48 p-2 xl:w-full xl:max-w-[220px]">
            <div className="relative aspect-2/3 overflow-hidden rounded-lg bg-zinc-800">
              {f.poster && posterOk ? <img src={f.poster} alt="" onError={() => setPosterOk(false)} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center px-3 text-center text-xs text-zinc-500">{f.poster ? "Couldn’t load this image" : "Poster preview"}</div>}
              {f.publishNow && <span className="anim-badge-glow absolute bottom-2 left-2 rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-black">NEW</span>}
              {f.isPremium && <span className="absolute left-2 top-2 rounded bg-yellow-500 px-1.5 py-0.5 text-[10px] font-bold text-black">PREMIUM</span>}
              <span className="absolute right-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] uppercase">{f.type}</span>
            </div>
            <p className="mt-2 truncate px-1 text-sm font-medium">{f.title || "Untitled"}</p>
            <p className="px-1 text-xs text-zinc-400">{previewYear} · {f.ageRating} · {f.language}</p>
            <p className="mt-1 truncate px-1 text-xs text-zinc-500">{f.genres.join(" · ") || "No genres"}</p>
          </div>
        </aside>
      </div>

      {!lists ? <Spinner /> : (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <ReleaseList title="Drafts (not live)" empty="No drafts. Untick “Publish immediately” to save one." items={lists.drafts} justAdded={justAdded}
            action={(it) => <button className="btn px-3 py-1 text-xs" onClick={() => setPublished(it, true)}>Publish now</button>} sub={(it) => `Created ${fmtDate(it.createdAt)}`} />
          <ReleaseList title="Recently published" empty="Nothing published yet." items={lists.recent} justAdded={justAdded}
            action={(it) => <button className="btn-ghost px-3 py-1 text-xs" onClick={() => setPublished(it, false)}>Unpublish</button>} sub={(it) => `Live since ${fmtDate(it.publishedAt || it.createdAt)}`} />
        </div>
      )}
    </>
  );
}

function ReleaseList({ title, items, empty, action, sub, justAdded }) {
  return (
    <section className="card p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {items.length === 0 ? <p className="text-sm text-zinc-400">{empty}</p> : (
        <ul className="stagger space-y-2">
          {items.map((it, i) => (
            <li key={it._id} style={{ "--i": i }} className={`flex items-center gap-3 rounded-lg border p-2 transition ${it._id === justAdded ? "border-emerald-500/60 bg-emerald-950/30" : "border-zinc-800"}`}>
              {it.poster ? <img src={it.poster} alt="" className="h-14 w-10 shrink-0 rounded object-cover" /> : <div className="h-14 w-10 shrink-0 rounded bg-zinc-800" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{it.title}</p>
                <p className="truncate text-xs text-zinc-400"><span className="capitalize">{it.type}</span> · {it.language} · {sub(it)}</p>
              </div>
              {action(it)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
