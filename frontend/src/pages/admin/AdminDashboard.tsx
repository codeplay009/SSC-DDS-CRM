import React, { useEffect, useState, useRef } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Link } from 'react-router-dom';
import api from '../../api/axios';

export const AdminDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState({ members: 0, aum: 0, baseRate: 0 });
  const [pendingData, setPendingData] = useState({ deposits: [], withdrawals: [] });
  const [loading, setLoading] = useState(true);

  // Modal State
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    children?: React.ReactNode;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  const expectedDateRef = useRef('');

  const fetchAdminData = async () => {
    try {
      const [membersRes, configRes, depositsRes, withdrawalsRes] = await Promise.all([
        api.get('/admin/members'),
        api.get('/admin/config'),
        api.get('/deposits/pending'),
        api.get('/withdrawals/pending')
      ]);
      
      const memberList = membersRes.data;
      const totalAum = memberList.reduce((acc: number, curr: any) => acc + (curr.currentBalance || 0), 0);
      
      setMetrics({
        members: memberList.length,
        aum: totalAum,
        baseRate: configRes.data?.baseAnnualInterestRate || 6
      });
      
      setPendingData({
        deposits: depositsRes.data,
        withdrawals: withdrawalsRes.data
      });
    } catch (error) {
      console.error('Failed to fetch admin data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const openDepositModal = (id: string, amount: number, name: string) => {
    setModalConfig({
      isOpen: true,
      title: 'Confirm Deposit',
      message: `Are you sure you want to process this deposit of ₹${amount} for ${name}?\n\nThis will permanently update their balance and trigger a receipt email.`,
      onConfirm: async () => {
        try {
          await api.put(`/deposits/${id}/confirm`);
          fetchAdminData();
        } catch (err: any) {
          alert(err.response?.data?.message || 'Failed to confirm deposit');
        }
      }
    });
  };

  const openWithdrawalModal = (id: string, amount: number, name: string) => {
    expectedDateRef.current = '';
    setModalConfig({
      isOpen: true,
      title: 'Approve Withdrawal',
      message: `Are you sure you want to approve this ₹${amount} withdrawal for ${name}?\n\nThis will send them an email confirmation of acceptance, but will NOT deduct their balance yet.`,
      children: (
        <div style={{ marginTop: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-main)', fontSize: '0.9rem' }}>
            Expected Payment Date (Required)
          </label>
          <input 
            type="date" 
            onChange={(e) => expectedDateRef.current = e.target.value}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
          />
        </div>
      ),
      onConfirm: async () => {
        if (!expectedDateRef.current) {
          alert('Expected Payment Date is required!');
          return;
        }
        try {
          await api.put(`/withdrawals/${id}/approve`, { expectedPaymentDate: expectedDateRef.current });
          fetchAdminData();
        } catch (err: any) {
          alert(err.response?.data?.message || 'Failed to approve withdrawal');
        }
      }
    });
  };

  const openPaidModal = (id: string, amount: number, name: string) => {
    setModalConfig({
      isOpen: true,
      title: 'Mark as Paid',
      message: `Are you sure you have manually transferred ₹${amount} to ${name}?\n\nClicking Confirm will officially deduct the balance from their account.`,
      onConfirm: async () => {
        try {
          await api.put(`/withdrawals/${id}/paid`);
          fetchAdminData();
        } catch (err: any) {
          alert(err.response?.data?.message || 'Failed to mark withdrawal as paid');
        }
      }
    });
  };

  if (loading) return <div className="dashboard-content">Loading...</div>;

  return (
    <div className="dashboard-content animate-fade-in">
      <ConfirmModal 
        isOpen={modalConfig.isOpen} 
        title={modalConfig.title} 
        message={modalConfig.message} 
        onConfirm={modalConfig.onConfirm} 
        onCancel={() => setModalConfig({ ...modalConfig, isOpen: false })} 
      >
        {modalConfig.children}
      </ConfirmModal>

      <h1 style={{ color: 'var(--primary)', marginBottom: '2rem' }}>Command Center</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <Card>
          <h3 style={{ color: 'var(--text-muted)' }}>Total Members</h3>
          <div style={{ fontSize: '2.5rem', fontWeight: '700' }}>{metrics.members}</div>
        </Card>
        <Card>
          <h3 style={{ color: 'var(--text-muted)' }}>Total AUM (Balance)</h3>
          <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--success)' }}>
            ₹{metrics.aum.toLocaleString()}
          </div>
        </Card>
        <Card>
          <h3 style={{ color: 'var(--text-muted)' }}>Base Rate</h3>
          <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--warning)' }}>
            {metrics.baseRate}%
          </div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <Card style={{ borderLeft: '4px solid var(--primary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Pending Deposits</h2>
            <Link to="/admin/deposits" className="badge badge-warning" style={{ textDecoration: 'none' }}>
              View All {pendingData.deposits.length}
            </Link>
          </div>
          {pendingData.deposits.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No deposits pending approval.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <tbody>
                  {pendingData.deposits.slice(0, 3).map((d: any) => (
                    <tr key={d._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.5rem 0', fontWeight: 600 }}>{d.memberId?.name}</td>
                      <td style={{ padding: '0.5rem 0', color: 'var(--success)' }}>₹{d.amount}</td>
                      <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>
                        <Button 
                          onClick={() => openDepositModal(d._id, d.amount, d.memberId?.name)}
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}
                        >
                          Approve
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        
        <Card style={{ borderLeft: '4px solid var(--danger)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Pending Withdrawals</h2>
            <Link to="/admin/withdrawals" className="badge badge-warning" style={{ textDecoration: 'none' }}>
              View All {pendingData.withdrawals.length}
            </Link>
          </div>
          {pendingData.withdrawals.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No withdrawals pending approval or payment.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <tbody>
                  {pendingData.withdrawals.slice(0, 5).map((w: any) => (
                    <tr key={w._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.5rem 0', fontWeight: 600 }}>{w.memberId?.name}</td>
                      <td style={{ padding: '0.5rem 0', color: w.status === 'approved' ? 'var(--success)' : 'var(--warning)' }}>₹{w.requestedAmount}</td>
                      <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>
                        {w.status === 'requested' ? (
                          <Button 
                            onClick={() => openWithdrawalModal(w._id, w.requestedAmount, w.memberId?.name)}
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}
                          >
                            Approve
                          </Button>
                        ) : (
                          <Button 
                            onClick={() => openPaidModal(w._id, w.requestedAmount, w.memberId?.name)}
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', background: 'var(--success)', color: '#fff' }}
                          >
                            Mark Paid
                          </Button>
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
