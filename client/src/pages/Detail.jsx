import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errMsg, fmtDate } from "../api.js";
import { useSession } from "../Session.jsx";
import { Avatar, Modal, Pagination, Spinner, Stars } from "../components/ui.jsx";

// Turns a normal YouTube link into an embeddable one; other URLs pass through.
const embedUrl = (url) => {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1` : url;
};

export default function Detail() {
  const { id } = useParams();
  const { user, profile, notify } = useSession();
  const nav = useNavigate();
  const [c, setC] = useState(null);
  const [error, setError] = useState("");
  const [season, setSeason] = useState(0);
  const [modal, setModal] = useState(null);
  const [reviews, setReviews] = useState({ items: [], page: 1, pages: 1 });
  const [form, setForm] = useState({ rating: 0, comment: "" });

  const loadReviews = useCallback((page = 1) => api.get(`/content/${id}/reviews?page=${page}`).then((r) => setReviews(r.data)), [id]);

  useEffect(() => {
    setC(null);
    setError("");
    setSeason(0);
    api.get(`/content/${id}`).then((r) => setC(r.data)).catch((e) => setError(errMsg(e)));
    loadReviews();
    if (user) api.get(`/content/${id}/reviews/mine`).then((r) => r.data && setForm({ rating: r.data.rating, comment: r.data.comment })).catch(() => {});
  }, [id, user, profile?._id, loadReviews]);

  const needLogin = () => {
    if (user) return false;
    nav("/login");
    return true;
  };

  const play = async (s, e) => {
    if (needLogin()) return;
    try {
      await api.post("/history", { contentId: id, season: s, episode: e, progressSeconds: 0 });
      setModal({ kind: "play", s, e });
    } catch (err) {
      if (err.response?.status === 403) setModal({ kind: "subscribe" });
      else notify(errMsg(err), "err");
    }
  };

  const toggleList = async () => {
    if (needLogin()) return;
    try {
      if (c.inWatchlist) await api.delete(`/watchlist/${id}`);
      else await api.post(`/watchlist/${id}`);
      setC({ ...c, inWatchlist: !c.inWatchlist });
      notify(c.inWatchlist ? "Removed from My List" : "Added to My List");
    } catch (err) {
      notify(errMsg(err), "err");
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!form.rating) return notify("Pick a star rating first", "err");
    try {
      await api.post(`/content/${id}/reviews`, form);
      notify("Review saved");
      await loadReviews();
      const r = await api.get(`/content/${id}`);
      setC(r.data);
    } catch (err) {
      notify(errMsg(err), "err");
    }
  };

  if (error) return <p className="py-20 text-center text-zinc-400">{error} <Link to="/" className="text-red-400">Go home</Link></p>;
  if (!c) return <Spinner />;
  const episodes = c.seasons?.[season]?.episodes || [];

  return (
    <>
      <section className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-xl">
        <img src={c.backdrop || c.poster} alt="" className="h-64 w-full object-cover opacity-60 sm:h-80" />
        <div className="absolute inset-0 bg-linear-to-t from-zinc-950 to-transparent" />
      </section>

      <div className="-mt-24 flex flex-col gap-6 px-1 sm:-mt-32 sm:flex-row sm:px-6">
        {c.poster && <img src={c.poster} alt={c.title} className="relative z-10 hidden w-44 shrink-0 self-start rounded-lg shadow-2xl sm:block" />}
        <div className="relative z-10">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{c.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-300">
            {c.ratingCount > 0 ? <span className="text-yellow-400">★ {c.avgRating} <span className="text-zinc-400">({c.ratingCount})</span></span> : <span className="text-zinc-400">No ratings yet</span>}
            <span>{c.releaseDate ? new Date(c.releaseDate).getUTCFullYear() : ""}</span>
            <span className="rounded border border-zinc-500 px-1.5 text-xs">{c.ageRating}</span>
            <span className="capitalize">{c.type}</span>
            {c.duration && <span>{Math.floor(c.duration / 60)}h {c.duration % 60}m</span>}
            <span>{c.language}</span>
            {c.isPremium && <span className="rounded bg-yellow-500 px-1.5 text-xs font-bold text-black">PREMIUM</span>}
          </p>
          <p className="mt-3 flex flex-wrap gap-2">{c.genres?.map((g) => <Link key={g} to={`/browse?genre=${g}`} className="rounded-full bg-zinc-800 px-3 py-0.5 text-xs hover:bg-zinc-700">{g}</Link>)}</p>
          <p className="mt-4 max-w-2xl text-zinc-300">{c.description}</p>
          {c.cast?.length > 0 && <p className="mt-3 text-sm text-zinc-400">Cast: <span className="text-zinc-200">{c.cast.join(", ")}</span></p>}
          {c.releaseDate && <p className="text-sm text-zinc-400">Released: {fmtDate(c.releaseDate)}</p>}

          {c.locked && <p className="mt-4 rounded-lg border border-yellow-600/50 bg-yellow-500/10 p-3 text-sm text-yellow-300">This is a premium title. <Link to="/plans" className="font-semibold underline">Subscribe</Link> to watch it.</p>}

          <div className="mt-5 flex flex-wrap gap-3">
            <button className="btn" onClick={() => play(c.type === "series" ? c.seasons?.[0]?.number : undefined, c.type === "series" ? 1 : undefined)}>▶ Play</button>
            {c.trailerUrl && <button className="btn-ghost" onClick={() => setModal({ kind: "trailer" })}>Trailer</button>}
            <button className="btn-ghost" onClick={toggleList}>{c.inWatchlist ? "✓ In My List" : "+ My List"}</button>
          </div>
        </div>
      </div>

      {c.type === "series" && c.seasons?.length > 0 && (
        <section className="mt-10">
          <div className="mb-3 flex flex-wrap gap-2">
            {c.seasons.map((s, i) => <button key={i} onClick={() => setSeason(i)} className={i === season ? "btn" : "btn-ghost"}>{s.title || `Season ${s.number}`}</button>)}
          </div>
          <ul className="card divide-y divide-zinc-800">
            {episodes.map((ep) => (
              <li key={ep.number} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span><span className="mr-3 text-zinc-500">{ep.number}</span>{ep.title}<span className="ml-2 text-zinc-500">{ep.duration} min</span></span>
                <button className="btn-ghost py-1" onClick={() => play(c.seasons[season].number, ep.number)}>▶ Play</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10 grid gap-8 md:grid-cols-5">
        <div className="md:col-span-2">
          <h2 className="mb-3 text-lg font-semibold">Rate &amp; review</h2>
          {user ? (
            <form onSubmit={submitReview} className="card space-y-3 p-4">
              <Stars value={form.rating} onChange={(rating) => setForm({ ...form, rating })} size="text-3xl" />
              <textarea className="input" rows={4} maxLength={1000} placeholder="Share your thoughts (optional)" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
              <button className="btn">Save review</button>
            </form>
          ) : <p className="text-sm text-zinc-400"><Link to="/login" className="text-red-400">Log in</Link> to rate this title.</p>}
        </div>
        <div className="md:col-span-3">
          <h2 className="mb-3 text-lg font-semibold">Reviews</h2>
          {reviews.items.length === 0 ? <p className="text-sm text-zinc-400">No reviews yet. Be the first!</p> : (
            <ul className="space-y-3">
              {reviews.items.map((r) => (
                <li key={r._id} className="card flex gap-3 p-3">
                  <Avatar profile={r.profile || { name: r.user?.name }} size={36} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{r.profile?.name || r.user?.name} <Stars value={r.rating} size="text-sm" /> <span className="text-xs text-zinc-500">{fmtDate(r.createdAt)}</span></p>
                    {r.comment && <p className="mt-1 whitespace-pre-line break-words text-sm text-zinc-300">{r.comment}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={reviews.page} pages={reviews.pages} onChange={loadReviews} />
        </div>
      </section>

      {modal?.kind === "trailer" && (
        <Modal wide onClose={() => setModal(null)}>
          <div className="aspect-video"><iframe className="h-full w-full rounded" src={embedUrl(c.trailerUrl)} title="Trailer" allow="autoplay; encrypted-media" allowFullScreen /></div>
        </Modal>
      )}
      {modal?.kind === "play" && (
        <Modal wide onClose={() => setModal(null)}>
          {(() => {
            const src = c.type === "series" ? c.seasons?.find((s) => s.number === modal.s)?.episodes?.find((e) => e.number === modal.e)?.videoUrl : c.videoUrl;
            return src ? <video src={src} controls autoPlay className="w-full rounded" /> : (
              <div className="py-10 text-center">
                <p className="text-lg font-semibold">Now playing: {c.title}{modal.s ? ` · S${modal.s}E${modal.e}` : ""}</p>
                <p className="mt-2 text-sm text-zinc-400">No video file is attached to this title yet (add a video URL in the admin panel). Your viewing history has been saved.</p>
              </div>
            );
          })()}
        </Modal>
      )}
      {modal?.kind === "subscribe" && (
        <Modal onClose={() => setModal(null)}>
          <h2 className="text-lg font-semibold">Subscription required</h2>
          <p className="mt-2 text-sm text-zinc-400">“{c.title}” is a premium title. Pick a plan to start watching.</p>
          <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setModal(null)}>Not now</button><Link to="/plans" className="btn">View plans</Link></div>
        </Modal>
      )}
    </>
  );
}
