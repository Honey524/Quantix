import React from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import WorkspaceHeader from '../components/layout/WorkspaceHeader';
import TabNavigation from '../components/layout/TabNavigation';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import Landing from '../pages/Landing';
import Login from '../pages/Login';
import Home from '../pages/Home';
import Search from '../pages/Search';
import Overview from '../pages/Overview';
import Sections from '../pages/Sections';
import Analysis from '../pages/Analysis';
import Chat from '../pages/Chat';
import Monitoring from '../pages/Monitoring';
import Screener from '../pages/Screener';
import { useParams } from 'react-router-dom';

const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#ece9ef] flex items-center justify-center text-zinc-700">
        Loading...
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/app" replace />;
  }

  return children;
};

const MainLayout = () => (
  <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100 font-sans antialiased">
    <Navbar />
    <div className="flex-1 flex flex-col">
      <Outlet />
    </div>
  </div>
);

const WorkspaceLayout = () => {
  const { company, year } = useParams();
  const { activeCompany, activeYear, setWorkspace } = useWorkspace();
  // Attempt to resolve route `company` param: it may be an encoded human name or a ticker symbol.
  // Prefer human-friendly name when possible using local BSE registry.
  React.useEffect(() => {
    if (!company || !year) return;

    const decoded = decodeURIComponent(company);
    let resolvedName = decoded;
    let resolvedTicker = decoded;

    try {
      // Lazy require to avoid circular deps in some builds
      // eslint-disable-next-line global-require
      const BSE_COMPANIES = require('../data/bse_companies').default;
      const match = BSE_COMPANIES.find(
        (c) =>
          c.symbol === decoded ||
          c.symbol === decoded.toUpperCase() ||
          c.info.toLowerCase() === decoded.toLowerCase()
      );
      if (match) {
        resolvedName = match.info;
        resolvedTicker = match.symbol;
      }
    } catch (e) {
      // If registry not available, fallback to decoded param as-is
    }

    if (decoded !== activeCompany || year !== activeYear) {
      setWorkspace(resolvedName, year, resolvedTicker);
    }
  }, [company, year, activeCompany, activeYear, setWorkspace]);

  return (
    <div className="flex-1 flex flex-col">
      <WorkspaceHeader />
      <TabNavigation />
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
};

export const AppRoutes = () => {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicOnlyRoute>
            <Landing />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/app" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/screener" element={<Screener />} />
        <Route path="/workspace/:company/:year" element={<WorkspaceLayout />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="sections" element={<Sections />} />
          <Route path="analysis" element={<Analysis />} />
          <Route path="chat" element={<Chat />} />
          <Route path="monitoring" element={<Monitoring />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
