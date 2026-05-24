import React, { useState } from 'react';
import { useToast } from '../../components/Toast.jsx';

export default function AuthGate({ onAuthSuccess }) {
  const [password, setPassword] = useState('');
  const addToast = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    const correctPassword = import.meta.env.VITE_TEACHER_PASSWORD || 'KishanbigBrain';
    
    if (password === correctPassword) {
      sessionStorage.setItem('isTeacher', 'true');
      addToast('Authorized successfully!', 'success');
      onAuthSuccess();
    } else {
      addToast('Incorrect password', 'error');
    }
  };

  return (
    <div className="page animate-fadeIn" style={{ justifyContent: 'center', minHeight: 'calc(100vh - 40px)' }}>
      <div className="card card--glass" style={{ textAlign: 'center', maxWidth: '360px' }}>
        <div style={{ fontSize: '4rem', marginBottom: 'var(--space-md)' }}>🔑</div>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, marginBottom: 'var(--space-sm)' }}>
          Teacher Dashboard
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-xl)' }}>
          Please enter the dashboard access password.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <input
            type="password"
            className="input"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
          />
          <button type="submit" className="btn btn--primary btn--full">
            Enter Dashboard
          </button>
        </form>
      </div>
    </div>
  );
}
