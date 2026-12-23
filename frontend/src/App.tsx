/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardPage from './pages/DashboardPage';
import UploadAuditPage from './pages/UploadAuditPage';
import AuditWorkspacePage from './pages/AuditWorkspacePage';
import FinancialSimulatorPage from './pages/FinancialSimulatorPage';
import CompareDocumentsPage from './pages/CompareDocumentsPage';
import NegotiationStudioPage from './pages/NegotiationStudioPage';
import AIAssistantPage from './pages/AIAssistantPage';
import DocumentVaultPage from './pages/DocumentVaultPage';
import DeadlineWatchdogPage from './pages/DeadlineWatchdogPage';
import ReportsInsightsPage from './pages/ReportsInsightsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<UploadAuditPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="audit" element={<UploadAuditPage />} />
          <Route path="audit/:id" element={<AuditWorkspacePage />} />
          <Route path="simulator" element={<FinancialSimulatorPage />} />
          <Route path="compare" element={<CompareDocumentsPage />} />
          <Route path="negotiation" element={<NegotiationStudioPage />} />
          <Route path="assistant" element={<AIAssistantPage />} />
          <Route path="vault" element={<DocumentVaultPage />} />
          <Route path="deadlines" element={<DeadlineWatchdogPage />} />
          <Route path="reports" element={<ReportsInsightsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
