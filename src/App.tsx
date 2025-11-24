import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
} from 'react-router-dom';
import { Toaster } from 'sonner';

// Components & Pages
import HomePage from './pages/HomePage';
import ProposalPage from './pages/ProposalPage';
import AuditPage from './pages/AuditPage';

// Context (Swap to ZanoAuthProvider when ready)
import { ZanoAuthProvider } from './context/MockAuthContext';
// import { ZanoAuthProvider } from './context/ZanoAuthContext';

// The Layout component wraps all pages
function Layout() {
  return (
    <div className="min-h-screen bg-background font-sans text-foreground antialiased">
      {/* The Outlet renders the current page (Home, Proposal, etc.) */}
      <Outlet />

      {/* The Toaster handles all pop-up notifications */}
      <Toaster position="top-center" richColors theme="dark" />
    </div>
  );
}

function App() {
  return (
    <ZanoAuthProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="proposal/:proposalId" element={<ProposalPage />} />
          <Route path="proposal/:proposalId/audit" element={<AuditPage />} />
        </Route>
      </Routes>
    </ZanoAuthProvider>
  );
}

export default App;
