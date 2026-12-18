import { Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout, MainLayout, RequireAuth } from "./components/Layouts.jsx";
import { Login, Register } from "./pages/AuthPages.jsx";
import Profiles from "./pages/Profiles.jsx";
import Home from "./pages/Home.jsx";
import Browse from "./pages/Browse.jsx";
import Detail from "./pages/Detail.jsx";
import { Watchlist, History } from "./pages/Library.jsx";
import Plans from "./pages/Plans.jsx";
import Account from "./pages/Account.jsx";
import Dashboard from "./pages/admin/Dashboard.jsx";
import AdminLogin from "./pages/admin/AdminLogin.jsx";
import Releases from "./pages/admin/Releases.jsx";
import { UsersPage, ContentPage, PlansPage, CouponsPage, SubscriptionsPage, PaymentsPage, ReviewsPage } from "./pages/admin/Pages.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route element={<RequireAuth />}>
        <Route path="/profiles" element={<Profiles />} />
      </Route>

      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="browse" element={<Browse />} />
        <Route path="title/:id" element={<Detail />} />
        <Route path="plans" element={<Plans />} />
        <Route element={<RequireAuth />}>
          <Route path="watchlist" element={<Watchlist />} />
          <Route path="history" element={<History />} />
          <Route path="account" element={<Account />} />
        </Route>
      </Route>

      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="releases" element={<Releases />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="content" element={<ContentPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="plans" element={<PlansPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="coupons" element={<CouponsPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
