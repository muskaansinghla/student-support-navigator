import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';
import AppShell from './components/AppShell.jsx';
import Backdrop from './components/Backdrop.jsx';
import RequireRole from './components/RequireRole.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Overview from './pages/staff/Overview.jsx';
import Queue from './pages/staff/Queue.jsx';
import StaffRequest from './pages/staff/StaffRequest.jsx';
import GetSupport from './pages/student/GetSupport.jsx';
import Home from './pages/student/Home.jsx';
import MyRequests from './pages/student/MyRequests.jsx';
import Resources from './pages/student/Resources.jsx';
import StudentRequest from './pages/student/StudentRequest.jsx';
import { warmUpModel } from './services/ai.js';

const STAFF_ROLES = ['staff', 'coordinator', 'admin'];

/** Routes for the student portal and the staff dashboard. */
export default function App() {
  useEffect(warmUpModel, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Backdrop />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/student"
            element={
              <RequireRole roles={['student']}>
                <AppShell />
              </RequireRole>
            }
          >
            <Route index element={<Home />} />
            <Route path="new" element={<GetSupport />} />
            <Route path="requests" element={<MyRequests />} />
            <Route path="requests/:id" element={<StudentRequest />} />
            <Route path="resources" element={<Resources />} />
          </Route>
          <Route
            path="/staff"
            element={
              <RequireRole roles={STAFF_ROLES}>
                <AppShell />
              </RequireRole>
            }
          >
            <Route index element={<Overview />} />
            <Route path="requests" element={<Queue />} />
            <Route path="requests/:id" element={<StaffRequest />} />
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <Toaster theme="dark" position="top-center" richColors />
      </BrowserRouter>
    </AuthProvider>
  );
}
