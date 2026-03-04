/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import AdminDashboard from './pages/AdminDashboard';
import MatchDetails from './pages/MatchDetails';
import VotePage from './pages/VotePage';
import PresentationMode from './pages/PresentationMode';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/matches/:id" element={<MatchDetails />} />
        <Route path="/admin/matches/:id/presentation" element={<PresentationMode />} />
        <Route path="/vote/:matchId" element={<VotePage />} />
      </Routes>
    </Router>
  );
}

