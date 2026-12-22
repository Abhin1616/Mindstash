import React, { useCallback, useEffect, useState, useRef } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard.jsx';
import AuthPage from './pages/AuthPage.jsx';
import GoogleAuthSuccess from './pages/GoogleAuthSuccess.jsx';
import CompleteProfile from './components/CompleteProfile.jsx';
import MyUploads from './pages/MyUploads.jsx';
import UploadMaterial from './pages/UploadMaterial.jsx';
import Profile from './pages/Profile.jsx';
import MyReports from './pages/MyReports.jsx';
import MyNotifications from './pages/MyNotifications.jsx';
import Rules from './pages/Rules.jsx';
import ModerationReports from './pages/ModerationReports.jsx';
import Chat from './pages/Chat.jsx';
import api from './config/api.js';
import toast from './utils/toast';
import ModDashboard from './pages/ModDashboard.jsx';
import ModerationUsers from './pages/ModerationUsers.jsx';
import MaterialPage from './pages/MaterialPage.jsx';
import Saved from './pages/Saved.jsx';
import Footer from './components/Footer.jsx';
import Landing from './pages/Landing.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import { AiProvider, clearAiStorage } from './context/AiContext.jsx';
import ServerWaking from './components/ServerWaking.jsx';
import { isServerDown } from './utils/serverDown';

const App = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [programs, setPrograms] = useState([]);
  const [sortByRecent, setSortByRecent] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [filters, setFilters] = useState({
    program: 'all',
    branch: 'all',
    semester: 'all',
    search: '',
    type: '',
    subject: '',
  });
  const [currentUserId, setCurrentUserId] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [role, setRole] = useState([]);
  const [isBanned, setIsBanned] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const banHandledRef = useRef(false);
  // Set when the backend is asleep or unreachable; bootKey re-runs the first requests once it answers.
  const [serverWaking, setServerWaking] = useState(false);
  const [bootKey, setBootKey] = useState(0);
  const handleServerReady = useCallback(() => { setServerWaking(false); setBootKey((k) => k + 1); }, []);
  // A sleeping server often holds the first request open instead of failing it, so nothing looks "down"
  // and the page stays empty. If the login check has not answered after 1.5s, show the waiting message.
  const [slowAuth, setSlowAuth] = useState(false);
  useEffect(() => {
    if (authChecked) { setSlowAuth(false); return undefined; }
    const t = setTimeout(() => setSlowAuth(true), 1500);
    return () => clearTimeout(t);
  }, [authChecked, bootKey]);

  const toggleSort = () => setSortByRecent(prev => !prev);

  // Program list: needed once, not every time the login state changes.
  useEffect(() => {
    api.get('/programs')
      .then((res) => setPrograms(res.data))
      .catch((err) => { if (isServerDown(err)) setServerWaking(true); });
  }, [bootKey]);

  // Who is logged in. Runs again after login or logout, but skips when the state is already known.
  useEffect(() => {
    const settled = authChecked && (
      (loggedIn && typeof role === 'string' && currentUserId) ||
      (!loggedIn && role === null && !currentUserId)
    );
    if (settled) return;

    const verify = async () => {
      try {
        const authRes = await api.get('/verify-token', { withCredentials: true });

        if (authRes.status === 200 && authRes.data?.user) {
          setCurrentUserId(authRes.data.user.userId);
          setRole(authRes.data.user.role);
          setIsBanned(authRes.data.user.isBanned)
          setLoggedIn(true);
        } else {
          setCurrentUserId(null);
          setRole(null);
          setIsBanned(false);
          setLoggedIn(false);
        }
        setAuthChecked(true);
      } catch (err) {
        // A sleeping server says nothing about the login. Do not log the visitor out because of it.
        if (isServerDown(err)) {
          setServerWaking(true);
          return;
        }
        setCurrentUserId(null);
        setRole(null);
        setIsBanned(false);
        setLoggedIn(false);
        setAuthChecked(true);
      }
    };

    verify();
  }, [role, loggedIn, currentUserId, authChecked, bootKey]);

  useEffect(() => {
    if (isBanned && !banHandledRef.current) {
      banHandledRef.current = true;
      clearAiStorage();

      const handleBan = async () => {
        toast.error("Your account has been suspended. You have been signed out.");

        try {
          await api.post("/logout", {}, { withCredentials: true });
          document.cookie = "acc_token=; Max-Age=0; path=/;";

        } catch (err) {
          console.error("Logout during ban failed:", err);
        }

        setLoggedIn(false);
        setCurrentUserId(null);
        setRole(null);
        setNotifications([]);
        navigate("/auth");
      };

      handleBan();
    }
  }, [isBanned, navigate]);




  useEffect(() => {
    if (serverWaking || !loggedIn) return;
    const interval = setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await api.get("/verify-token", { withCredentials: true });
        if (res.data?.user?.isBanned) {
          setIsBanned(true);
        }
      } catch (err) {
        console.error("Verify-token polling failed", err);
      }
    }, 60000);

  return () => clearInterval(interval);
  }, [serverWaking, loggedIn]);


  const handleLogout = async () => {
    try {
      await api.post('/logout', {}, { withCredentials: true });
      clearAiStorage(); // a shared computer should not keep the last student's conversation
      setRole(null);
      setLoggedIn(false);
      setCurrentUserId(null);
      setNotifications([]);
      navigate('/', { replace: true });
      toast.success("You have been logged out")
    } catch (err) {
      console.error('Logout failed:', err);
      toast.error("Could not log out. Please try again.");
    }
  };

  useEffect(() => {
    if (!loggedIn || serverWaking) return;

    const fetchNotifications = async () => {
      try {
        const res = await api.get("/notifications", { withCredentials: true });
        if (res.data?.notifications) {
          setNotifications(res.data.notifications);
        }
      } catch (err) {
        console.error("Error fetching notifications", err);
      }
    };

    fetchNotifications(); // Initial fetch

    const interval = setInterval(fetchNotifications, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [loggedIn, serverWaking]);

  // The home page has nothing to show until the login check answers. Show the same card as the waiting
  // screen, quiet at first, and let the message fade in if the server has not answered after 1.5s.
  const bootingHome = !authChecked && pathname === '/';
  if (serverWaking || (slowAuth && !authChecked) || bootingHome) {
    return <ServerWaking quiet={!serverWaking && !slowAuth} onReady={handleServerReady} />;
  }

  const browse = (
  <Dashboard
    key={role}
    role={role}
    programs={programs}
    filters={filters}
    sortByRecent={sortByRecent}
    setFilters={setFilters}
    toggleSort={toggleSort}
    currentUserId={currentUserId}
  />
  );

  // Pages that need an account wait for the auth check, then send visitors to log in.
  const requireLogin = (page) => (!authChecked ? null : loggedIn ? page : <Navigate to="/auth" replace />);
  const requireModerator = (page) => (!authChecked ? null : loggedIn && role === 'moderator' ? page : <Navigate to="/" replace />);
  // The assistant fills the screen, so a footer would only push it off the page.
  const hideFooter = pathname === '/chat' || pathname === '/ask-ai';

  return (
    <AiProvider userId={loggedIn ? currentUserId : null}>
    <div className="bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 min-h-screen">
      <ScrollToTop />
            <Navbar
        key={role}
        handleLogout={handleLogout}
        setLoggedIn={setLoggedIn}
        loggedIn={loggedIn}
        notifications={notifications}
        filters={filters}
        setFilters={setFilters}
        role={role}
      />

      <main className="pt-14 px-4 sm:px-6 lg:px-8 pb-12 min-h-[calc(100vh-8rem)]">
        <Routes>
          <Route path="/" element={!authChecked ? null : loggedIn ? browse : <Landing setFilters={setFilters} loggedIn={loggedIn} />} />
          <Route path="/browse" element={browse} />
          <Route path="/about" element={<Landing setFilters={setFilters} loggedIn={loggedIn} />} />
          <Route path="/material/:id" element={<MaterialPage currentUserId={currentUserId} role={role} />} />
          <Route path="/saved" element={requireLogin(<Saved />)} />
          <Route path="/google-auth-success" element={<GoogleAuthSuccess />} />
          <Route path="/uploads" element={requireLogin(<MyUploads currentUserId={currentUserId} />)} />
          <Route path="/community-guidelines" element={<Rules />} />
          <Route path="/reports" element={requireLogin(<MyReports />)} />
          <Route path="/profile" element={requireLogin(<Profile programs={programs} />)} />
          <Route path="/upload-material" element={requireLogin(<UploadMaterial currentUserId={currentUserId} programs={programs} />)} />
          <Route path="/chat" element={requireLogin(<Chat />)} />
          {notifications && (
            <Route
              path="/notifications"
              element={<MyNotifications notifications={notifications} setNotifications={setNotifications} />}
            />
          )}
          <Route
            path="/auth"
            element={
              <AuthPage
                programs={programs}
                setLoggedIn={setLoggedIn}
                setCurrentUserId={setCurrentUserId}
                loggedIn={loggedIn}
                handleLogout={handleLogout}
              />
            }
          />
          <Route
            path="/complete-profile"
            element={
              <CompleteProfile
                programs={programs}
                setLoggedIn={setLoggedIn}
                setCurrentUserId={setCurrentUserId}
              />
            }
          />
          <Route path="/moderation" element={requireModerator(<ModDashboard />)} />
          <Route path="/user-moderation" element={requireModerator(<ModerationUsers />)} />
          <Route path="/report-moderation" element={requireModerator(<ModerationReports />)} />
          <Route path="/ask-ai" element={<Navigate to="/chat" replace />} />
        </Routes>
      </main>
      {!hideFooter && <Footer />}
    </div>
    </AiProvider>
  );
};

export default App;
