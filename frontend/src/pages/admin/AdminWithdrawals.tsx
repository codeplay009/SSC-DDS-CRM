import React, { useEffect, useState, useRef } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import api from '../../api/axios';

export const AdminWithdrawals: React.FC = () => {
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    children?: React.ReactNode;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  const expectedDateRef = useRef('');

  const fetchWithdrawals = async () => {
    try {
      const res = await api.get('/withdrawals/pending');
      setWithdrawals(res.data);
    } catch (err) {
      console.error('Failed to fetch pending withdrawals', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const openApproveModal = (id: string, amount: number, name: string) => {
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
          fetchWithdrawals();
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
          fetchWithdrawals();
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
      <h1 style={{ color: 'var(--primary)', marginBottom: '2rem' }}>Pending & Approved Withdrawals</h1>
      
      <Card>
        {withdrawals.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No pending withdrawals in queue.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', minWidth: '700px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '1rem' }}>Request Date</th>
                  <th style={{ padding: '1rem' }}>Member</th>
                  <th style={{ padding: '1rem' }}>Current Balance</th>
                  <th style={{ padding: '1rem' }}>Requested Amt</th>
                  <th style={{ padding: '1rem' }}>Status</th>
                  <th style={{ padding: '1rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {withdrawals.map(w => (
                  <tr key={w._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '1rem', verticalAlign: 'top' }}>{new Date(w.requestedAt || w.createdAt || Date.now()).toLocaleDateString()}</td>
                    <td style={{ padding: '1rem', verticalAlign: 'top' }} className="text-break">
                      <div style={{ fontWeight: 600, marginBottom: '0.4rem', lineHeight: '1.4' }}>{w.memberId?.name || 'Unknown'}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>ID: {w.memberId?.memberId}</div>
                    </td>
                    <td style={{ padding: '1rem', verticalAlign: 'top' }}>₹{w.memberId?.currentBalance}</td>
                    <td style={{ padding: '1rem', verticalAlign: 'top' }}>
                      <div style={{ color: 'var(--warning)', fontWeight: 'bold' }}>
                        Requested: ₹{w.requestedAmount}
                      </div>
                      {w.status === 'approved' && w.netPayout && (
                        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
                          <span style={{ color: w.adjustmentAmount < 0 ? 'var(--danger)' : 'var(--success)' }}>
                            {w.ruleApplied === 'penalty' ? 'Penalty' : w.ruleApplied === 'interest' ? 'Interest' : 'No Adj.'}: 
                            {w.adjustmentAmount < 0 ? ` -₹${Math.abs(w.adjustmentAmount)}` : ` +₹${w.adjustmentAmount}`}
                          </span>
                          <div style={{ color: 'var(--primary)', fontWeight: 'bold', marginTop: '0.2rem' }}>
                            Net Payout: ₹{w.netPayout}
                          </div>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '1rem', verticalAlign: 'top' }}>
                      <span className={`badge ${w.status === 'approved' ? 'badge-success' : 'badge-warning'}`}>
                        {w.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right', verticalAlign: 'top' }}>
                      {w.status === 'requested' ? (
                        <Button onClick={() => openApproveModal(w._id, w.requestedAmount, w.memberId?.name)}>
                          Approve
                        </Button>
                      ) : (
                        <Button style={{ background: 'var(--success)', color: '#fff' }} onClick={() => openPaidModal(w._id, w.requestedAmount, w.memberId?.name)}>
                          Mark as Paid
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
  );
};
