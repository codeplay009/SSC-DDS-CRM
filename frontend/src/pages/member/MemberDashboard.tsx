import React, { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { Upload, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const MemberDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [history, setHistory] = useState<{ deposits: any[], withdrawals: any[] }>({ deposits: [], withdrawals: [] });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [profileRes, historyRes] = await Promise.all([
          api.get('/members/me'),
          api.get('/members/me/history')
        ]);
        setProfile(profileRes.data);
        setHistory(historyRes.data);
      } catch (error) {
        console.error('Failed to load dashboard', error);
      }
    };
    fetchDashboardData();
  }, []);

  if (!profile) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;

  return (
    <div className="dashboard-content animate-fade-in">
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ color: 'var(--primary)' }}>Welcome back, {profile.name || profile.username}!</h1>
        <p style={{ color: 'var(--text-muted)' }}>Member ID: {profile.memberId}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <Card>
          <h3 style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Current Balance</h3>
          <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--success)' }}>
            ₹{profile.currentBalance.toLocaleString()}
          </div>
        </Card>
        
        <Card>
          <h3 style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Scheme Started On</h3>
          <div style={{ fontSize: '1.5rem', fontWeight: '500' }}>
            {new Date(profile.schemeStartDate).toLocaleDateString()}
          </div>
        </Card>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <Button onClick={() => navigate('/member/report-deposit')}>Report Deposit</Button>
        <Button variant="outline" onClick={() => navigate('/member/withdraw')}>Request Withdrawal</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginTop: '2rem' }}>
        <Card style={{ borderLeft: '4px solid var(--danger)' }}>
          <h2 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Upload size={20} /> Withdrawal History
          </h2>
          {history.withdrawals.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No withdrawals on record.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <th style={{ padding: '0.5rem 0', textAlign: 'left' }}>Date</th>
                    <th style={{ padding: '0.5rem 0', textAlign: 'left' }}>Amount</th>
                    <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Status & Tracking</th>
                  </tr>
                </thead>
                <tbody>
                  {history.withdrawals.map((w: any) => (
                    <tr key={w._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.5rem 0' }}>{new Date(w.requestedAt).toLocaleDateString()}</td>
                      <td style={{ padding: '0.5rem 0', color: 'var(--danger)' }}>₹{w.requestedAmount}</td>
                      <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>
                        {w.status === 'requested' && <span className="badge badge-warning">Pending Review</span>}
                        {w.status === 'paid' && <span className="badge badge-success">Paid</span>}
                        {w.status === 'approved' && (
                          <div>
                            <span className="badge badge-primary">Approved</span>
                            {w.expectedPaymentDate && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                Expect payout: {new Date(w.expectedPaymentDate).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card style={{ borderLeft: '4px solid var(--success)' }}>
          <h2 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Download size={20} /> Deposit History
          </h2>
          {history.deposits.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No deposits on record.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <th style={{ padding: '0.5rem 0', textAlign: 'left' }}>Date</th>
                    <th style={{ padding: '0.5rem 0', textAlign: 'left' }}>Amount</th>
                    <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.deposits.map((d: any) => (
                    <tr key={d._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.5rem 0' }}>{new Date(d.depositDate).toLocaleDateString()}</td>
                      <td style={{ padding: '0.5rem 0', color: 'var(--success)' }}>₹{d.amount}</td>
                      <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>
                        {d.confirmedBy ? (
                          <span className="badge badge-success">Confirmed</span>
                        ) : (
                          <span className="badge badge-warning">Pending</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
