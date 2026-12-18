import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const AVATAR_COLORS = [
  "from-red-500 to-orange-500", "from-blue-500 to-cyan-400", "from-green-500 to-emerald-300", "from-purple-500 to-pink-400",
  "from-yellow-400 to-orange-400", "from-teal-500 to-sky-400", "from-pink-500 to-rose-400", "from-indigo-500 to-violet-400",
  "from-lime-400 to-green-500", "from-fuchsia-500 to-purple-500", "from-amber-500 to-red-400", "from-slate-500 to-zinc-400",
];

export const Avatar = ({ profile, size = 36 }) => (
  <div
    className={`grid shrink-0 place-items-center rounded-md bg-linear-to-br font-bold text-white ${AVATAR_COLORS[profile?.avatar || 0]}`}
    style={{ width: size, height: size, fontSize: size * 0.45 }}
  >
    {profile?.name?.[0]?.toUpperCase() || "?"}
  </div>
);

export const Spinner = ({ className = "py-20" }) => (
  <div className={`flex justify-center ${className}`}>
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-700 border-t-red-500" />
  </div>
);

export const Stars = ({ value = 0, onChange, size = "text-lg" }) => (
  <span className={`inline-flex ${size}`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        disabled={!onChange}
        onClick={() => onChange?.(n)}
        className={`${n <= Math.round(value) ? "text-yellow-400" : "text-zinc-600"} ${onChange ? "cursor-pointer hover:scale-110" : "cursor-default"}`}
        aria-label={`${n} star`}
      >
        ★
      </button>
    ))}
  </span>
);

export const Pagination = ({ page, pages, onChange }) =>
  pages > 1 && (
    <div className="mt-8 flex items-center justify-center gap-3 text-sm">
      <button className="btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span className="text-zinc-400">Page {page} of {pages}</span>
      <button className="btn-ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );

export const Modal = ({ onClose, children, wide }) => {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="anim-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className={`card anim-pop max-h-[90vh] w-full overflow-y-auto p-5 ${wide ? "max-w-3xl" : "max-w-md"}`} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
};

export const Empty = ({ children }) => <p className="py-16 text-center text-zinc-400">{children}</p>;

const NEW_DAYS = 14;
export const isNewRelease = (item) => item.publishedAt && Date.now() - new Date(item.publishedAt).getTime() < NEW_DAYS * 864e5;

export const ContentCard = ({ item }) => (
  <Link to={`/title/${item._id}`} className="poster-card group block w-full">
    <div className="poster-frame relative aspect-2/3 overflow-hidden rounded-lg bg-zinc-800">
      {isNewRelease(item) && <span className="anim-badge-glow absolute bottom-2 left-2 z-10 rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-black">NEW</span>}
      {item.poster && <img src={item.poster} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />}
      {item.isPremium && <span className="absolute left-2 top-2 rounded bg-yellow-500 px-1.5 py-0.5 text-[10px] font-bold text-black">PREMIUM</span>}
      <span className="absolute right-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] uppercase">{item.type}</span>
    </div>
    <p className="mt-2 truncate text-sm font-medium">{item.title}</p>
    <p className="text-xs text-zinc-400">
      {item.releaseDate ? new Date(item.releaseDate).getUTCFullYear() : ""} · {item.ageRating}
      {item.ratingCount > 0 && <span className="text-yellow-400"> · ★ {item.avgRating}</span>}
    </p>
  </Link>
);

export const Row = ({ title, subtitle, items }) =>
  items?.length > 0 && (
    <section className="anim-fade-up mb-6">
      <h2 className="mb-1 text-lg font-semibold">{title}</h2>
      {subtitle && <p className="mb-2 text-xs text-zinc-400">{subtitle}</p>}
      <div className="no-scrollbar stagger -mx-4 flex gap-3 overflow-x-auto px-4 pb-4 pt-2">
        {items.map((it, i) => (
          <div key={it._id} className="w-36 shrink-0 sm:w-40" style={{ "--i": Math.min(i, 10) }}><ContentCard item={it} /></div>
        ))}
      </div>
    </section>
  );

// Counts up from 0 to `value` once it mounts (or whenever value changes).
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString("en-IN"), duration = 900 }) {
  const [n, setN] = useState(0);
  const raf = useRef();
  useEffect(() => {
    const target = Number(value) || 0;
    const start = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - start) / duration);
      setN(target * (1 - Math.pow(1 - k, 3))); // ease-out cubic
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration]);
  return <>{format(n)}</>;
}
