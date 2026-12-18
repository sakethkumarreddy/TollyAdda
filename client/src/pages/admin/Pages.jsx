import api, { GENRES, LANGUAGES, RATINGS, fmtDate, money } from "../../api.js";
import ResourcePage from "./ResourcePage.jsx";

const Badge = ({ on, yes = "Yes", no = "No", good = true }) => (
  <span className={`rounded px-2 py-0.5 text-xs ${on === good ? "bg-emerald-900/60 text-emerald-300" : "bg-zinc-800 text-zinc-400"}`}>{on ? yes : no}</span>
);
const Status = ({ s }) => {
  const color = { active: "emerald", paid: "emerald", visible: "emerald", cancelled: "zinc", expired: "zinc", hidden: "zinc", failed: "red", created: "amber", processing: "amber" }[s] || "zinc";
  const cls = { emerald: "bg-emerald-900/60 text-emerald-300", zinc: "bg-zinc-800 text-zinc-400", red: "bg-red-900/60 text-red-300", amber: "bg-amber-900/60 text-amber-300" }[color];
  return <span className={`rounded px-2 py-0.5 text-xs ${cls}`}>{s}</span>;
};

export const UsersPage = () => (
  <ResourcePage
    title="Users" endpoint="/admin/users" searchable
    columns={[
      { label: "Name", key: "name" },
      { label: "Email", key: "email" },
      { label: "Role", key: "role" },
      { label: "Status", render: (r) => <Badge on={r.isBlocked} yes="Blocked" no="Active" good={false} /> },
      { label: "Joined", render: (r) => fmtDate(r.createdAt) },
    ]}
    actions={[
      { label: (r) => (r.isBlocked ? "Unblock" : "Block"), show: (r) => r.role !== "admin", run: (r) => api.patch(`/admin/users/${r._id}/block`, { isBlocked: !r.isBlocked }) },
      { label: () => "Delete", show: (r) => r.role !== "admin", confirm: (r) => `Delete ${r.name} and all their data?`, run: (r) => api.delete(`/admin/users/${r._id}`) },
    ]}
  />
);

export const ContentPage = () => (
  <ResourcePage
    title="Movies & Series" endpoint="/admin/content" searchable fetchOne
    extraFilters={{ param: "type", label: "All types", options: ["movie", "series"] }}
    defaults={{ type: "movie", language: "English", ageRating: "PG-13", isPublished: true, isPremium: false, genres: [], cast: [], seasons: [] }}
    columns={[
      { label: "Poster", render: (r) => r.poster ? <img src={r.poster} alt="" className="h-12 w-8 rounded object-cover" /> : "—" },
      { label: "Title", key: "title" },
      { label: "Type", key: "type" },
      { label: "Rating", render: (r) => (r.ratingCount ? `★ ${r.avgRating} (${r.ratingCount})` : "—") },
      { label: "Views", key: "views" },
      { label: "Premium", render: (r) => <Badge on={r.isPremium} /> },
      { label: "Published", render: (r) => <Badge on={r.isPublished} /> },
    ]}
    fields={[
      { key: "title", label: "Title", required: true },
      { key: "type", label: "Type", type: "select", options: ["movie", "series"] },
      { key: "description", label: "Description", type: "textarea" },
      { key: "genres", label: `Genres (e.g. ${GENRES.slice(0, 3).join(", ")})`, type: "list" },
      { key: "cast", label: "Cast", type: "list" },
      { key: "releaseDate", label: "Release date", type: "date" },
      { key: "language", label: "Language", type: "select", options: LANGUAGES },
      { key: "ageRating", label: "Age rating", type: "select", options: RATINGS },
      { key: "duration", label: "Duration (minutes, movies)", type: "number" },
      { key: "poster", label: "Poster image URL" },
      { key: "backdrop", label: "Backdrop image URL" },
      { key: "trailerUrl", label: "Trailer URL (YouTube or video)" },
      { key: "videoUrl", label: "Video URL (movies)" },
      { key: "seasons", label: "Seasons (JSON, series only)", type: "json" },
      { key: "isPremium", label: "Premium (subscription required)", type: "checkbox" },
      { key: "isPublished", label: "Published", type: "checkbox" },
    ]}
    actions={[{ label: (r) => (r.isPublished ? "Unpublish" : "Publish"), run: (r) => api.patch(`/admin/content/${r._id}/publish`, { isPublished: !r.isPublished }) }]}
  />
);

export const PlansPage = () => (
  <ResourcePage
    title="Plans" endpoint="/admin/plans"
    defaults={{ durationDays: 30, maxProfiles: 4, isActive: true, features: [] }}
    columns={[
      { label: "Name", key: "name" },
      { label: "Price", render: (r) => money(r.price) },
      { label: "Duration", render: (r) => `${r.durationDays} days` },
      { label: "Profiles", key: "maxProfiles" },
      { label: "Features", render: (r) => r.features?.join(", ") },
      { label: "Active", render: (r) => <Badge on={r.isActive} /> },
    ]}
    fields={[
      { key: "name", label: "Name", required: true },
      { key: "price", label: "Price (₹)", type: "number", required: true },
      { key: "durationDays", label: "Duration (days)", type: "number", required: true },
      { key: "maxProfiles", label: "Max profiles", type: "number" },
      { key: "features", label: "Features", type: "list" },
      { key: "isActive", label: "Active", type: "checkbox" },
    ]}
  />
);

export const CouponsPage = () => (
  <ResourcePage
    title="Coupons" endpoint="/admin/coupons"
    defaults={{ discountType: "percent", usageLimit: 0, isActive: true }}
    columns={[
      { label: "Code", key: "code" },
      { label: "Discount", render: (r) => (r.discountType === "percent" ? `${r.value}%` : money(r.value)) },
      { label: "Used", render: (r) => `${r.usedCount}${r.usageLimit ? ` / ${r.usageLimit}` : ""}` },
      { label: "Expires", render: (r) => fmtDate(r.expiresAt) },
      { label: "Active", render: (r) => <Badge on={r.isActive} /> },
    ]}
    fields={[
      { key: "code", label: "Code", required: true },
      { key: "discountType", label: "Type", type: "select", options: ["percent", "flat"] },
      { key: "value", label: "Value (% or ₹)", type: "number", required: true },
      { key: "usageLimit", label: "Usage limit (0 = unlimited)", type: "number" },
      { key: "expiresAt", label: "Expires on", type: "date" },
      { key: "isActive", label: "Active", type: "checkbox" },
    ]}
  />
);

export const SubscriptionsPage = () => (
  <ResourcePage
    title="Subscriptions" endpoint="/admin/subscriptions"
    columns={[
      { label: "User", render: (r) => r.user ? `${r.user.name} (${r.user.email})` : "Deleted user" },
      { label: "Plan", render: (r) => r.plan?.name },
      { label: "Status", render: (r) => <Status s={r.status} /> },
      { label: "Start", render: (r) => fmtDate(r.startDate) },
      { label: "End", render: (r) => fmtDate(r.endDate) },
    ]}
    actions={[{ label: () => "Cancel", show: (r) => r.status === "active", confirm: () => "Cancel this subscription?", run: (r) => api.patch(`/admin/subscriptions/${r._id}/cancel`) }]}
  />
);

export const PaymentsPage = () => (
  <ResourcePage
    title="Payments" endpoint="/admin/payments"
    extraFilters={{ param: "status", label: "All statuses", options: ["paid", "created", "processing", "failed"] }}
    columns={[
      { label: "Date", render: (r) => fmtDate(r.createdAt) },
      { label: "User", render: (r) => r.user?.email || "Deleted user" },
      { label: "Plan", render: (r) => r.plan?.name },
      { label: "Coupon", render: (r) => r.couponCode || "—" },
      { label: "Amount", render: (r) => money(r.amount) },
      { label: "Gateway", key: "gateway" },
      { label: "Status", render: (r) => <Status s={r.status} /> },
    ]}
  />
);

export const ReviewsPage = () => (
  <ResourcePage
    title="Reviews" endpoint="/admin/reviews"
    columns={[
      { label: "Title", render: (r) => r.content?.title || "Deleted title" },
      { label: "User", render: (r) => r.user?.email },
      { label: "Rating", render: (r) => `${"★".repeat(r.rating)}` },
      { label: "Comment", render: (r) => <span className="line-clamp-2 max-w-xs">{r.comment || "—"}</span> },
      { label: "Status", render: (r) => <Status s={r.status} /> },
    ]}
    actions={[
      { label: (r) => (r.status === "visible" ? "Hide" : "Show"), run: (r) => api.patch(`/admin/reviews/${r._id}`, { status: r.status === "visible" ? "hidden" : "visible" }) },
      { label: () => "Delete", confirm: () => "Delete this review?", run: (r) => api.delete(`/admin/reviews/${r._id}`) },
    ]}
  />
);
