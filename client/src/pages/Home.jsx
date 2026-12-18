import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api.js";
import { useSession } from "../Session.jsx";
import { Row, Spinner } from "../components/ui.jsx";

export default function Home() {
  const { user, profile } = useSession();
  const [data, setData] = useState(null);
  const [recs, setRecs] = useState(null);
  const [continueRows, setContinue] = useState([]);
  const [i, setI] = useState(0);

  useEffect(() => {
    let live = true;
    setData(null);
    api.get("/content/home").then((r) => live && setData(r.data));
    if (user && profile) {
      api.get("/recommendations").then((r) => live && setRecs(r.data)).catch(() => {});
      api.get("/history").then((r) => live && setContinue(r.data.map((h) => h.content))).catch(() => {});
    }
    return () => { live = false; };
  }, [user, profile]);

  useEffect(() => {
    if (!data?.hero?.length) return;
    const t = setInterval(() => setI((n) => (n + 1) % data.hero.length), 6000);
    return () => clearInterval(t);
  }, [data]);

  if (!data) return <Spinner />;
  const hero = data.hero[i];

  return (
    <>
      {hero && (
        <section className="relative -mx-4 mb-8 overflow-hidden rounded-xl sm:mx-0">
          <div key={hero._id} className="anim-fade-in h-72 overflow-hidden sm:h-96"><img src={hero.backdrop || hero.poster} alt="" className="anim-kenburns h-full w-full object-cover" /></div>
          <div className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/50 to-transparent" />
          <div key={`t-${hero._id}`} className="anim-fade-up absolute bottom-0 p-5 sm:p-8">
            <p className="mb-1 text-xs uppercase tracking-widest text-red-400">{hero.type} · {hero.genres?.join(" · ")}</p>
            <h1 className="text-3xl font-extrabold sm:text-5xl">{hero.title}</h1>
            <p className="mt-2 hidden max-w-xl text-sm text-zinc-300 sm:block">{hero.description}</p>
            <Link to={`/title/${hero._id}`} className="btn mt-4">View details</Link>
          </div>
          <div className="absolute bottom-3 right-4 flex gap-1.5">
            {data.hero.map((_, n) => <button key={n} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} className={`h-1.5 rounded-full transition-all duration-500 ${n === i ? "w-6 bg-red-500" : "w-1.5 bg-zinc-500 hover:bg-zinc-300"}`} />)}
          </div>
        </section>
      )}
      <Row title="Continue watching" items={continueRows.slice(0, 15)} />
      <Row title="Recommended for you" subtitle={recs?.basedOn?.length ? `Because you like ${recs.basedOn.join(", ")}` : "Popular right now"} items={recs?.items} />
      <Row title="Trending now" items={data.trending} />
      <Row title="New on Streamify" subtitle="Freshly added by our team" items={data.latest} />
      <Row title="Top rated" items={data.topRated} />
      {!data.trending.length && <p className="py-16 text-center text-zinc-400">No titles yet. Run <code>npm run seed</code> in the server folder.</p>}
    </>
  );
}
