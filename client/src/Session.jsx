import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "./api.js";

const Ctx = createContext(null);
export const useSession = () => useContext(Ctx);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState(() => localStorage.getItem("profileId"));
  const [loading, setLoading] = useState(() => !!localStorage.getItem("token"));
  const [toast, setToast] = useState(null);

  const notify = useCallback((msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const selectProfile = useCallback((id) => {
    if (id) localStorage.setItem("profileId", id);
    else localStorage.removeItem("profileId");
    setProfileId(id || null);
  }, []);

  const loadProfiles = useCallback(async () => {
    const { data } = await api.get("/profiles");
    setProfiles(data);
    if (!data.some((p) => p._id === localStorage.getItem("profileId"))) selectProfile(null);
    return data;
  }, [selectProfile]);

  const refreshMe = useCallback(async () => {
    const { data } = await api.get("/auth/me");
    setUser(data.user);
    setSubscription(data.subscription);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("profileId");
    setUser(null);
    setSubscription(null);
    setProfiles([]);
    setProfileId(null);
  }, []);

  const login = useCallback(
    async (token, u) => {
      localStorage.setItem("token", token);
      setUser(u);
      const [ps] = await Promise.all([loadProfiles(), refreshMe()]);
      return ps;
    },
    [loadProfiles, refreshMe]
  );

  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    Promise.all([refreshMe(), loadProfiles()]).catch(logout).finally(() => setLoading(false));
  }, [refreshMe, loadProfiles, logout]);

  useEffect(() => {
    window.addEventListener("auth:logout", logout);
    return () => window.removeEventListener("auth:logout", logout);
  }, [logout]);

  const profile = profiles.find((p) => p._id === profileId) || null;
  const isSubscribed = user?.role === "admin" || !!subscription;

  const value = useMemo(
    () => ({ user, subscription, isSubscribed, profiles, profile, loading, toast, notify, login, logout, selectProfile, loadProfiles, refreshMe }),
    [user, subscription, isSubscribed, profiles, profile, loading, toast, notify, login, logout, selectProfile, loadProfiles, refreshMe]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
