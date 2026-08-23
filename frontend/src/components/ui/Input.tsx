import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Input: React.FC<InputProps> = ({ label, id, className = '', ...props }) => {
  return (
    <div className={`input-group ${className}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} className="input-field" {...props} />
    </div>
  );
};
