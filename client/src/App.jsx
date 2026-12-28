import React, { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './shared/hooks/useAuth';
import Navbar from './shared/components/Navbar';
import Footer from './shared/components/Footer';
import ToastContainer from './shared/components/Toast';
import ProtectedRoute from './shared/components/ProtectedRoute';
import VoiceAssistant from './shared/voice/VoiceAssistant';

import HomePage from './shared/pages/HomePage';
import LoginPage from './shared/auth/LoginPage';
import FarmerRegisterPage from './shared/auth/FarmerRegisterPage';
import CustomerRegisterPage from './shared/auth/CustomerRegisterPage';
import MarketplacePage from './customer/MarketplacePage';
import CropDetailsPage from './customer/CropDetailsPage';
import CustomerDashboardPage from './customer/CustomerDashboardPage';
import FarmerDashboardPage from './farmer/FarmerDashboardPage';
import AddCropPage from './farmer/AddCropPage';
import ManageCropsPage from './farmer/ManageCropsPage';
import AnalyticsDashboardPage from './analytics/AnalyticsDashboardPage';

export default function App() {
  const [toasts, setToasts] = useState([]);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-cream flex flex-col font-sans text-charcoal">
          <Navbar
            voiceOpen={voiceOpen}
            onToggleVoice={() => setVoiceOpen((prev) => !prev)}
          />

          <main className="flex-grow">
            <Routes>
              <Route
                path="/"
                element={<HomePage onOpenVoice={() => setVoiceOpen(true)} />}
              />
              <Route path="/login" element={<LoginPage showToast={showToast} />} />
              <Route
                path="/register/farmer"
                element={<FarmerRegisterPage showToast={showToast} />}
              />
              <Route
                path="/register/customer"
                element={<CustomerRegisterPage showToast={showToast} />}
              />

              <Route
                path="/marketplace"
                element={<MarketplacePage showToast={showToast} />}
              />
              <Route
                path="/crops/:id"
                element={<CropDetailsPage showToast={showToast} />}
              />
              <Route path="/analytics" element={<AnalyticsDashboardPage />} />

              {/* Farmer Protected Routes */}
              <Route
                path="/farmer/dashboard"
                element={
                  <ProtectedRoute allowedRole="FARMER">
                    <FarmerDashboardPage showToast={showToast} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/add-crop"
                element={
                  <ProtectedRoute allowedRole="FARMER">
                    <AddCropPage showToast={showToast} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/edit-crop/:id"
                element={
                  <ProtectedRoute allowedRole="FARMER">
                    <AddCropPage showToast={showToast} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/manage-crops"
                element={
                  <ProtectedRoute allowedRole="FARMER">
                    <ManageCropsPage showToast={showToast} />
                  </ProtectedRoute>
                }
              />

              {/* Customer Protected Route */}
              <Route
                path="/customer/dashboard"
                element={
                  <ProtectedRoute allowedRole="CUSTOMER">
                    <CustomerDashboardPage showToast={showToast} />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <Footer />

          <VoiceAssistant
            isOpen={voiceOpen}
            onOpen={() => setVoiceOpen(true)}
            onClose={() => setVoiceOpen(false)}
          />

          <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
