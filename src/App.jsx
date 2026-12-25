import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NetworkProvider } from './contexts/NetworkContext';
import { SocketProvider } from './contexts/SocketContext';
import { ToastProvider } from './contexts/ToastContext';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';

// Public Pages
import Landing from './pages/public/Landing';
import About from './pages/public/About';
import HowItWorks from './pages/public/HowItWorks';
import Resources from './pages/public/Resources';
import Contact from './pages/public/Contact';

// Auth Pages
import Register from './pages/auth/Register';
import Login from './pages/auth/Login';
import VerifyEmail from './pages/auth/VerifyEmail';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Citizen Pages
import CitizenDashboard from './pages/citizen/CitizenDashboard';
import CreateRequest from './pages/citizen/CreateRequest';
import MyRequests from './pages/citizen/MyRequests';
import RequestDetails from './pages/citizen/RequestDetails';
import OfflineRequests from './pages/citizen/OfflineRequests';
import RelayNetwork from './pages/citizen/RelayNetwork';
import VoiceAssistant from './pages/citizen/VoiceAssistant';
import EmergencyAlerts from './pages/citizen/EmergencyAlerts';

// Official Multi-Responder Console (Police, Ambulance / EMS, Flood Rescue)
import ResponderConsole from './pages/responder/ResponderConsole';

// Common Pages
import ProfileSettings from './pages/common/ProfileSettings';

// Volunteer Pages
import VolunteerDashboard from './pages/volunteer/VolunteerDashboard';
import AssignedRequests from './pages/volunteer/AssignedRequests';
import AvailableResources from './pages/volunteer/AvailableResources';
import VolunteerProfile from './pages/volunteer/VolunteerProfile';
import TaskHistory from './pages/volunteer/TaskHistory';
import AvailableTasks from './pages/volunteer/AvailableTasks';
import MyAvailability from './pages/volunteer/MyAvailability';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import RequestManagement from './pages/admin/RequestManagement';
import ResourceManagement from './pages/admin/ResourceManagement';
import VolunteerManagement from './pages/admin/VolunteerManagement';
import CitizenManagement from './pages/admin/CitizenManagement';
import AlertManagement from './pages/admin/AlertManagement';
import RequestAllocation from './pages/admin/RequestAllocation';
import Analytics from './pages/admin/Analytics';
import SyncMonitor from './pages/admin/SyncMonitor';
import ActivityLogs from './pages/admin/ActivityLogs';
import AiIntelligence from './pages/admin/AiIntelligence';
import ResourceIntelligence from './pages/admin/ResourceIntelligence';
import SmartDispatch from './pages/admin/SmartDispatch';
import Predictions from './pages/admin/Predictions';

function getRoleDashboardPath(role) {
  if (role === 'admin') return '/admin';
  if (role === 'volunteer') return '/volunteer';
  if (role === 'police') return '/police';
  if (role === 'ambulance') return '/ambulance';
  if (role === 'rescue') return '/rescue';
  return '/citizen';
}

function DashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-sb-blue border-t-transparent" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: { pathname: '/dashboard' } }} replace />;
  }
  return <Navigate to={getRoleDashboardPath(user.role)} replace />;
}

/**
 * Allows offline-first tools (/citizen/create, /citizen/offline, /citizen/relay-network)
 * to use DashboardLayout when signed in, or PublicLayout when offline/unauthenticated.
 */
function AdaptiveOfflineShell() {
  const { user } = useAuth();
  return user ? <DashboardLayout /> : <PublicLayout padded />;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <NetworkProvider>
              <SocketProvider>
                <BrowserRouter>
                <Routes>
                  {/* Public Routes */}
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<Landing />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/how-it-works" element={<HowItWorks />} />
                    <Route path="/resources" element={<Resources />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/verify-email" element={<VerifyEmail />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                  </Route>

                  {/* Role-Aware Unified Dashboard Entry */}
                  <Route path="/dashboard" element={<DashboardRedirect />} />

                  {/* Offline-Capable Citizen & D2D Relay Routes (Works Authenticated or Offline Guest) */}
                  <Route element={<AdaptiveOfflineShell />}>
                    <Route path="/citizen/create" element={<CreateRequest />} />
                    <Route path="/citizen/offline" element={<OfflineRequests />} />
                    <Route path="/citizen/relay-network" element={<RelayNetwork />} />
                    <Route path="/citizen/voice-assistant" element={<VoiceAssistant />} />
                    <Route path="/citizen/emergency-alerts" element={<EmergencyAlerts />} />
                  </Route>

                  {/* Protected Citizen Routes */}
                  <Route
                    element={
                      <ProtectedRoute allowedRoles={['citizen']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/citizen" element={<CitizenDashboard />} />
                    <Route path="/citizen/requests" element={<MyRequests />} />
                    <Route path="/citizen/requests/:requestId" element={<RequestDetails />} />
                  </Route>

                  {/* Protected Official Responder Dashboards */}
                  <Route
                    element={
                      <ProtectedRoute allowedRoles={['police']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/police" element={<ResponderConsole roleType="police" />} />
                  </Route>
                  <Route
                    element={
                      <ProtectedRoute allowedRoles={['ambulance']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/ambulance" element={<ResponderConsole roleType="ambulance" />} />
                  </Route>
                  <Route
                    element={
                      <ProtectedRoute allowedRoles={['rescue']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/rescue" element={<ResponderConsole roleType="rescue" />} />
                  </Route>

                  {/* Protected Volunteer & Responder Shared Operational Routes */}
                  <Route
                    element={
                      <ProtectedRoute allowedRoles={['volunteer', 'police', 'ambulance', 'rescue']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/volunteer" element={<VolunteerDashboard />} />
                    <Route path="/volunteer/assigned" element={<AssignedRequests />} />
                    <Route path="/volunteer/available-tasks" element={<AvailableTasks />} />
                    <Route path="/volunteer/availability" element={<MyAvailability />} />
                    <Route path="/volunteer/resources" element={<AvailableResources />} />
                    <Route path="/volunteer/profile" element={<VolunteerProfile />} />
                    <Route path="/volunteer/history" element={<TaskHistory />} />
                  </Route>

                  {/* Protected Shared Account Settings Route */}
                  <Route
                    element={
                      <ProtectedRoute
                        allowedRoles={['citizen', 'volunteer', 'police', 'ambulance', 'rescue', 'admin']}
                      >
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/settings" element={<ProfileSettings />} />
                  </Route>

                  {/* Protected Admin / Coordinator Routes */}
                  <Route
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/admin" element={<AdminDashboard />} />
                    <Route path="/admin/requests" element={<RequestManagement />} />
                    <Route path="/admin/resources" element={<ResourceManagement />} />
                    <Route path="/admin/volunteers" element={<VolunteerManagement />} />
                    <Route path="/admin/citizens" element={<CitizenManagement />} />
                    <Route path="/admin/alerts" element={<AlertManagement />} />
                    <Route path="/admin/allocation" element={<RequestAllocation />} />
                    <Route path="/admin/analytics" element={<Analytics />} />
                    <Route path="/admin/sync" element={<SyncMonitor />} />
                    <Route path="/admin/logs" element={<ActivityLogs />} />
                    <Route path="/admin/ai-intelligence" element={<AiIntelligence />} />
                    <Route path="/admin/resource-intelligence" element={<ResourceIntelligence />} />
                    <Route path="/admin/smart-dispatch" element={<SmartDispatch />} />
                    <Route path="/admin/predictions" element={<Predictions />} />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
              </SocketProvider>
            </NetworkProvider>
          </AuthProvider>
        </ToastProvider>
    </LanguageProvider>
  </MotionConfig>
  );
}
