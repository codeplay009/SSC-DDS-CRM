import React, { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import api from '../../api/axios';

export const AdminDeposits: React.FC = () => {
  const [deposits, setDeposits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  const fetchDeposits = async () => {
    try {
      const res = await api.get('/deposits/pending');
      setDeposits(res.data);
    } catch (err) {
      console.error('Failed to fetch pending deposits', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeposits();
  }, []);

  const openDepositModal = (id: string, amount: number, name: string) => {
    setModalConfig({
      isOpen: true,
      title: 'Confirm Deposit',
      message: `Are you sure you want to process this deposit of ₹${amount} for ${name}?\n\nThis will permanently update their balance and trigger a receipt email.`,
      onConfirm: async () => {
        try {
          await api.put(`/deposits/${id}/confirm`);
          fetchDeposits();
        } catch (err: any) {
          alert(err.response?.data?.message || 'Failed to confirm deposit');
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
      />
      <h1 style={{ color: 'var(--primary)', marginBottom: '2rem' }}>Pending Deposits</h1>
      
      <Card>
        {deposits.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No pending deposits to approve.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', minWidth: '600px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '1rem' }}>Date</th>
                  <th style={{ padding: '1rem' }}>Member</th>
                  <th style={{ padding: '1rem' }}>UTR / Ref No.</th>
                  <th style={{ padding: '1rem' }}>Amount</th>
                  <th style={{ padding: '1rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {deposits.map(d => (
                  <tr key={d._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '1rem', verticalAlign: 'top' }}>{new Date(d.depositDate).toLocaleDateString()}</td>
                    <td style={{ padding: '1rem', verticalAlign: 'top' }} className="text-break">
                      <div style={{ fontWeight: 600, marginBottom: '0.4rem', lineHeight: '1.4' }}>{d.memberId?.name || 'Unknown'}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>ID: {d.memberId?.memberId}</div>
                    </td>
                    <td style={{ padding: '1rem', fontFamily: 'monospace', verticalAlign: 'top' }} className="text-break">{d.utr}</td>
                    <td style={{ padding: '1rem', color: 'var(--success)', fontWeight: 'bold', verticalAlign: 'top' }}>₹{d.amount}</td>
                    <td style={{ padding: '1rem', textAlign: 'right', verticalAlign: 'top' }}>
                      <Button onClick={() => openDepositModal(d._id, d.amount, d.memberId?.name)}>
                        Confirm & Process
                      </Button>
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
