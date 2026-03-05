import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import AmbulanceDashboard from './pages/AmbulanceDashboard';
import PoliceDashboard from './pages/PoliceDashboard';
import './index.css';

function App() {
  return (
    <Router>
      <div className="app-container">
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/ambulance" element={<AmbulanceDashboard />} />
          <Route path="/police" element={<PoliceDashboard />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
