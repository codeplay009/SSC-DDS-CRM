import React from 'react';
import { Button } from './Button';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ isOpen, title, message, onConfirm, onCancel, children }) => {
  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, backdropFilter: 'blur(4px)'
    }}>
      <div className="animate-fade-in" style={{
        background: 'var(--surface)', padding: '2rem', borderRadius: '16px',
        maxWidth: '450px', width: '90%', border: '1px solid rgba(255,255,255,0.1)',
        boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
      }}>
        <h2 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>{title}</h2>
        <p style={{ marginBottom: children ? '1rem' : '2rem', color: 'var(--text-muted)', lineHeight: '1.6', whiteSpace: 'pre-line' }}>{message}</p>
        {children && <div style={{ marginBottom: '2rem' }}>{children}</div>}
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <Button variant="outline" onClick={onCancel} style={{ padding: '0.5rem 1.5rem' }}>Cancel</Button>
          <Button onClick={() => { onConfirm(); onCancel(); }} style={{ padding: '0.5rem 1.5rem' }}>Confirm</Button>
        </div>
      </div>
    </div>
  );
};
