import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Enforces role-based and email-verification route protection on the frontend.
 * Backend Spring Security remains the authoritative enforcement layer.
 */
export default function ProtectedRoute({ allowedRole, children }) {
  const { isAuthenticated, isEmailVerified, user } = useAuth();

  if (!isAuthenticated || !isEmailVerified) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user?.role !== allowedRole) {
    return <Navigate to="/" replace />;
  }

  return children;
}
