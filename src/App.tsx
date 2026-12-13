import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import ApplicationLayout from "./layouts/application-layout";
import WorkspaceLayout02 from "./layouts/workspace-layout-02";
import Landing from "./pages/landing";
import Auth from "./pages/auth";
import AuthCallback from "./pages/auth/callback";
import Overview from "./pages/overview";
import Employees from "./pages/employees";
import NewEmployee from "./pages/employees/new";
import EmployeeDetail from "./pages/employee-detail";
import CalendarPage from "./pages/calendar";
import Settings from "./pages/settings";
import NotFound from "./pages/not-found";
import { AuthProvider } from "./lib/auth/auth-provider";
import { ProtectedRoute } from "./components/protected-route";
import { SeedDataProvider, SupabaseDataProvider } from "./lib/data-provider";
import { FilterProvider } from "./lib/filter-context";

import { GroupWorkspace, Reset } from "./GroupWorkspace";
function Entry() {
  const q = new URLSearchParams(window.location.search);
  if (q.has("reset") || window.location.hash.includes("type=recovery"))
    return <Navigate replace to="/reset" />;
  if (q.has("join") || q.has("reference")) {
    const dest = "/groups" + window.location.search;
    sessionStorage.setItem("gsReturn", dest);
    return <Navigate replace to={dest} />;
  }
  return <Landing />;
}
const queryClient = new QueryClient();

function ProtectedAppShell({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <SupabaseDataProvider>
        <FilterProvider>{children}</FilterProvider>
      </SupabaseDataProvider>
    </ProtectedRoute>
  );
}

function DemoShell({ children }: { children: React.ReactNode }) {
  return (
    <SeedDataProvider>
      <FilterProvider>{children}</FilterProvider>
    </SeedDataProvider>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route element={<ApplicationLayout />}>
            <Route path="/" element={<Entry />} />
            <Route path="/reset" element={<Reset />} />
            <Route path="/auth" element={<Auth />} />
            {/* Managed OAuth + email-confirmation return. SocialAuthButtons always
                redirects here, so this route must exist or SSO dead-ends on a 404. */}
            <Route path="/auth/callback" element={<AuthCallback />} />
          </Route>

          {/* Demo routes — seed data, no auth */}
          <Route
            element={
              <DemoShell>
                <WorkspaceLayout02 />
              </DemoShell>
            }
          >
            <Route path="/demo/overview" element={<Overview />} />
            <Route path="/demo/employees" element={<Employees />} />
            <Route path="/demo/employees/new" element={<NewEmployee />} />
            <Route path="/demo/employees/:id" element={<EmployeeDetail />} />
            <Route path="/demo/calendar" element={<CalendarPage />} />
            <Route path="/demo/settings" element={<Settings />} />
          </Route>

          {/* Protected routes — Supabase data, auth required */}
          <Route
            element={
              <ProtectedAppShell>
                <WorkspaceLayout02 />
              </ProtectedAppShell>
            }
          >
            {[
              "/overview",
              "/groups",
              "/groups/new",
              "/history",
              "/settings",
            ].map((path) => (
              <Route key={path} path={path} element={<GroupWorkspace />} />
            ))}
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
    <Toaster />
  </QueryClientProvider>
);

export default App;
