import React, { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import api from '../../api/axios';
import { useNavigate } from 'react-router-dom';

export const RequestWithdrawal: React.FC = () => {
  const navigate = useNavigate();
  const [amount, setAmount] = useState('');
  const [balance, setBalance] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const res = await api.get('/members/me');
        setBalance(res.data.currentBalance);
      } catch (err) {
        setError('Failed to fetch current balance');
      }
    };
    fetchBalance();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (balance !== null && Number(amount) > balance) {
      setError('Requested amount exceeds current balance.');
      return;
    }

    setModalConfig({
      isOpen: true,
      title: 'Confirm Withdrawal Request',
      message: `Are you sure you want to request a withdrawal of ₹${amount}?\n\nOnce approved, this amount will be deducted from your balance and sent to your registered bank account.`,
      onConfirm: async () => {
        setIsLoading(true);
        try {
          await api.post('/withdrawals', {
            requestedAmount: Number(amount)
          });
          navigate('/member/dashboard');
        } catch (err: any) {
          setError(err.response?.data?.message || 'Failed to request withdrawal');
          setIsLoading(false);
        }
      }
    });
  };

  return (
    <div className="dashboard-content animate-fade-in" style={{ display: 'flex', justifyContent: 'center' }}>
      <ConfirmModal 
        isOpen={modalConfig.isOpen} 
        title={modalConfig.title} 
        message={modalConfig.message} 
        onConfirm={modalConfig.onConfirm} 
        onCancel={() => setModalConfig({ ...modalConfig, isOpen: false })} 
      />
      <Card className="w-full" style={{ maxWidth: '600px' }}>
        <h2 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>Request Withdrawal</h2>
        
        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase' }}>Current Balance Available</label>
            <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)', borderRadius: '8px', marginTop: '0.5rem', color: 'var(--success)', fontSize: '1.5rem', fontWeight: 'bold' }}>
              {balance !== null ? `₹${balance.toLocaleString()}` : 'Loading...'}
            </div>
          </div>

          <Input 
            label="Requested Amount (₹)" 
            type="number" 
            min="1" 
            max={balance || undefined}
            value={amount} 
            onChange={(e) => setAmount(e.target.value)} 
            required 
            placeholder="Enter amount to withdraw"
          />

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <Button type="submit" isLoading={isLoading} style={{ flex: 1 }}>
              Request Withdrawal
            </Button>
            <Button variant="outline" type="button" onClick={() => navigate('/member/dashboard')} style={{ flex: 1 }}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
