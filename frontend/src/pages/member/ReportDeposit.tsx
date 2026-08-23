import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import { useNavigate } from 'react-router-dom';

export const ReportDeposit: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [amount, setAmount] = useState('');
  const [utr, setUtr] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!amount || !utr) {
      setError('Please fill out all fields.');
      return;
    }

    setModalConfig({
      isOpen: true,
      title: 'Confirm Deposit Report',
      message: `Are you sure you want to submit a deposit report for ₹${amount} with UTR / Reference No: ${utr}?\n\nPlease double check these details. False reporting may lead to account suspension.`,
      onConfirm: async () => {
        setIsLoading(true);
        try {
          await api.post('/deposits', {
            amount: Number(amount),
            utr
          });
          navigate('/member/dashboard');
        } catch (err: any) {
          setError(err.response?.data?.message || 'Failed to submit deposit');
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
        <h2 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>Report Deposit</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Please transfer the amount to the society's bank account and submit the UTR/Reference number here for confirmation.
        </p>

        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Frozen Details */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase' }}>Member ID</label>
              <div className="text-break" style={{ padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                {user?.memberId || 'N/A'}
              </div>
            </div>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase' }}>Name</label>
              <div className="text-break" style={{ padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                {user?.name || user?.username}
              </div>
            </div>
          </div>

          <Input 
            label="Amount (₹)" 
            type="number" 
            min="1" 
            value={amount} 
            onChange={(e) => setAmount(e.target.value)} 
            required 
            placeholder="e.g. 5000"
          />
          
          <Input 
            label="Transaction ID (UTR / Reference No.)" 
            type="text" 
            value={utr} 
            onChange={(e) => setUtr(e.target.value)} 
            required 
            placeholder="Enter the 12-digit UTR from your bank app"
          />

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <Button type="submit" isLoading={isLoading} style={{ flex: 1 }}>
              Submit for Confirmation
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
