import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Login } from './pages/Login';
import { MemberDashboard } from './pages/member/MemberDashboard';
import { Profile } from './pages/member/Profile';
import { ReportDeposit } from './pages/member/ReportDeposit';
import { RequestWithdrawal } from './pages/member/RequestWithdrawal';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminMembers } from './pages/admin/AdminMembers';
import { AdminDeposits } from './pages/admin/AdminDeposits';
import { AdminWithdrawals } from './pages/admin/AdminWithdrawals';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminLogs } from './pages/admin/AdminLogs';

const ProtectedRoute = ({ children, allowedRole }: { children: React.ReactNode, allowedRole: 'admin' | 'member' }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== allowedRole) return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/member/dashboard'} replace />;
  return <>{children}</>;
};

function App() {
  const { user } = useAuth();

  return (
    <div className="app-container">
      {user && <Navbar />}
      <div className="dashboard-layout">
        <Routes>
          <Route path="/" element={user ? <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/member/dashboard'} replace /> : <Login />} />
          
          <Route path="/member/dashboard" element={<ProtectedRoute allowedRole="member"><MemberDashboard /></ProtectedRoute>} />
          <Route path="/member/profile" element={<ProtectedRoute allowedRole="member"><Profile /></ProtectedRoute>} />
          <Route path="/member/report-deposit" element={<ProtectedRoute allowedRole="member"><ReportDeposit /></ProtectedRoute>} />
          <Route path="/member/withdraw" element={<ProtectedRoute allowedRole="member"><RequestWithdrawal /></ProtectedRoute>} />
          
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRole="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/members" element={<ProtectedRoute allowedRole="admin"><AdminMembers /></ProtectedRoute>} />
          <Route path="/admin/deposits" element={<ProtectedRoute allowedRole="admin"><AdminDeposits /></ProtectedRoute>} />
          <Route path="/admin/withdrawals" element={<ProtectedRoute allowedRole="admin"><AdminWithdrawals /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute allowedRole="admin"><AdminSettings /></ProtectedRoute>} />
          <Route path="/admin/logs" element={<ProtectedRoute allowedRole="admin"><AdminLogs /></ProtectedRoute>} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
