import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { authApi } from "../api/client.js";

const AuthContext = createContext(null);

// 1-Day Session Configuration (in milliseconds)
export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours (1 Day)
export const SESSION_WARNING_MS = 5 * 60 * 1000;         // 5 minutes warning before expiry
const ACTIVITY_THROTTLE_MS = 60 * 1000;                  // Throttle user activity writes to once per 60s
const CHECK_INTERVAL_MS = 30 * 1000;                     // Expiry check interval: 30s

function isSessionExpired() {
  if (typeof window === "undefined") return false;
  const token = localStorage.getItem("va_token");
  if (!token) return true;
  const sessionStart = parseInt(localStorage.getItem("va_session_start") || "0", 10);
  if (!sessionStart) return false;
  return Date.now() - sessionStart >= SESSION_DURATION_MS;
}

function clearSessionStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("va_token");
  localStorage.removeItem("va_user");
  localStorage.removeItem("va_session_start");
  localStorage.removeItem("va_last_active");
}

export const AuthProvider = ({ children }) => {
  // Synchronously initialize user & auth status from localStorage for zero-flicker persistency
  const [user, setUser] = useState(() => {
    try {
      if (isSessionExpired()) {
        clearSessionStorage();
        return null;
      }
      const stored = localStorage.getItem("va_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (isSessionExpired()) {
      clearSessionStorage();
      return false;
    }
    return !!localStorage.getItem("va_token");
  });

  const [loading, setLoading] = useState(false);
  const [sessionExpiringSoon, setSessionExpiringSoon] = useState(false);
  const lastActivityRef = useRef(Date.now());

  const logout = useCallback((reason) => {
    clearSessionStorage();
    setIsAuthenticated(false);
    setUser(null);
    setSessionExpiringSoon(false);

    if (reason === "expired") {
      window.dispatchEvent(
        new CustomEvent("va_session_expired", {
          detail: { message: "Your 24-hour login session has expired for security. Please sign in again." }
        })
      );
    }
  }, []);

  // Efficient session expiry checker ($O(1)$ computation)
  const checkSessionStatus = useCallback(() => {
    const token = localStorage.getItem("va_token");
    if (!token) return;

    const sessionStart = parseInt(localStorage.getItem("va_session_start") || "0", 10);
    if (!sessionStart) return;

    const elapsed = Date.now() - sessionStart;
    if (elapsed >= SESSION_DURATION_MS) {
      logout("expired");
    } else if (SESSION_DURATION_MS - elapsed <= SESSION_WARNING_MS) {
      setSessionExpiringSoon(true);
    } else {
      setSessionExpiringSoon(false);
    }
  }, [logout]);

  // On mount — verify token with backend and initialize activity tracking
  useEffect(() => {
    const token = localStorage.getItem("va_token");
    if (token && !isSessionExpired()) {
      authApi.me()
        .then(({ user: u }) => {
          if (u) {
            setUser(u);
            setIsAuthenticated(true);
            localStorage.setItem("va_user", JSON.stringify(u));
            if (!localStorage.getItem("va_session_start")) {
              localStorage.setItem("va_session_start", Date.now().toString());
            }
          }
        })
        .catch((err) => {
          const msg = String(err?.message || "");
          if (msg.includes("401") || msg.includes("Invalid") || msg.includes("expired") || msg.includes("required")) {
            logout("expired");
          }
        });
    }

    // High performance throttled activity recorder (passive listeners, zero render cost)
    const updateActivity = () => {
      const now = Date.now();
      if (now - lastActivityRef.current >= ACTIVITY_THROTTLE_MS) {
        lastActivityRef.current = now;
        if (localStorage.getItem("va_token")) {
          localStorage.setItem("va_last_active", now.toString());
        }
      }
    };

    const activityEvents = ["mousedown", "keydown", "scroll", "touchstart"];
    activityEvents.forEach((evt) => {
      window.addEventListener(evt, updateActivity, { passive: true });
    });

    // Lightweight timer for periodic session expiration checks
    const intervalId = setInterval(checkSessionStatus, CHECK_INTERVAL_MS);

    // Visibility & focus check: when user wakes laptop or switches back to tab
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        checkSessionStatus();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", checkSessionStatus);

    // Cross-tab synchronization via storage event
    const handleStorage = (e) => {
      if (e.key === "va_token" && !e.newValue) {
        setIsAuthenticated(false);
        setUser(null);
        setSessionExpiringSoon(false);
      } else if (e.key === "va_token" && e.newValue) {
        setIsAuthenticated(true);
        try {
          const storedUser = localStorage.getItem("va_user");
          if (storedUser) setUser(JSON.parse(storedUser));
        } catch {}
      }
    };
    window.addEventListener("storage", handleStorage);

    // Listen to custom session expired event from API client (401s)
    const handleSessionExpiredEvent = () => {
      setIsAuthenticated(false);
      setUser(null);
      setSessionExpiringSoon(false);
    };
    window.addEventListener("va_session_expired", handleSessionExpiredEvent);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, updateActivity);
      });
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", checkSessionStatus);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("va_session_expired", handleSessionExpiredEvent);
    };
  }, [checkSessionStatus, logout]);

  const saveSession = (token, u) => {
    const now = Date.now().toString();
    localStorage.setItem("va_token", token);
    localStorage.setItem("va_user", JSON.stringify(u));
    localStorage.setItem("va_session_start", now);
    localStorage.setItem("va_last_active", now);
    setUser(u);
    setIsAuthenticated(true);
    setSessionExpiringSoon(false);
  };

  // login — calls backend, stores JWT & session timestamps
  const login = async (email, password) => {
    const { token, user: u } = await authApi.login(email, password);
    saveSession(token, u);
    return u;
  };

  // register — calls backend, stores JWT & session timestamps
  const register = async (name, email, password, phone) => {
    const { token, user: u } = await authApi.register(name, email, password, phone);
    saveSession(token, u);
    return u;
  };

  // loginWithGoogle — sends Google profile or token, stores JWT & session timestamps
  const loginWithGoogle = async (googleData) => {
    const { token, user: u } = await authApi.googleLogin(googleData);
    saveSession(token, u);
    return u;
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem("va_user", JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{
      isAuthenticated,
      user,
      login,
      register,
      loginWithGoogle,
      updateUser,
      logout,
      isAdmin: user?.role === "admin",
      loading,
      sessionExpiringSoon,
      SESSION_DURATION_MS
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider wrapper");
  }
  return context;
}
