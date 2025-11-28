import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useHMSStore, selectIsConnectedToRoom } from "@100mslive/react-sdk";
import { AuthProvider, useAuth } from "./context/AuthContext";
import JoinForm from "./JoinForm";
import Conference from "./Conference";
import LobbyQueue from "./components/LobbyQueue";
import SessionGuard from "./components/SessionGuard";
import MeetingGuard from "./components/MeetingGuard";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import './styles/index.css';

function AppHeader() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';
  
  // Don't render header for auth pages as they have their own
  if (isAuthPage) {
    return null;
  }
  
  return (
    <header className="app-header">
      <h1>
        {/* <img 
          src="/acko-insurance-logo-icon.webp" 
          alt="ACKO Insurance" 
          className="header-logo"
        /> */}
        Agent Dashboard
      </h1>
      <StatusIndicator />
    </header>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <AppHeader />
          <main className="app-main">
            <Routes>
              <Route path="/" element={<Navigate to="/queue" replace />} />
              <Route path="/queue" element={
                <ProtectedRoute requiredRole="agent">
                  <MeetingGuard>
                    <LobbyQueue />
                  </MeetingGuard>
                </ProtectedRoute>
              } />
              <Route path="/meeting/:sessionId" element={
                <ProtectedRoute requiredRole="agent">
                  <SessionGuard>
                    <Conference />
                  </SessionGuard>
                </ProtectedRoute>
              } />
              <Route path="/join" element={
                <ProtectedRoute requiredRole="agent">
                  <MeetingGuard>
                    <JoinForm />
                  </MeetingGuard>
                </ProtectedRoute>
              } />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              {/* Catch-all route - redirects any unknown URL to login page */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </main>
          {/* <NetworkDiagnostic /> */}
          {/* <SessionDebug /> */}
        </div>
      </Router>
    </AuthProvider>
  );
}

function StatusIndicator() {
  const isConnected = useHMSStore(selectIsConnectedToRoom);
  const location = useLocation();
  const { user, profile, signOut } = useAuth();
  
  const getStatus = () => {
    if (isConnected) {
      return <span className="status connected">🟢 In Call</span>;
    } else if (location.pathname.startsWith('/meeting/')) {
      return <span className="status connecting">🟡 Connecting...</span>;
    } else {
      return <span className="status ready">🔵 Ready</span>;
    }
  };

  const handleSignOut = async () => {
    // console.log('user', user);
    // console.log('profile', profile);
    // console.log('profile.profile.name', profile?.profile?.name);
    // console.log('user.name', user.name);
    try {
      await signOut();
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  return (
    <div className="agent-info flex items-center space-x-2">
      {getStatus()}
      {user && (
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600 px-6">
            Welcome, {profile?.profile?.name || user.name}
          </span>
          <button
            onClick={handleSignOut}
            className="text-sm text-indigo-600 hover:text-indigo-500"
          >
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
