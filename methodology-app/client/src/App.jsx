import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './components/Layout';
import Home from './pages/Home';
import Phase1 from './pages/Phase1';
import Phase2 from './pages/Phase2';
import Phase3 from './pages/Phase3';
import Regulations from './pages/Regulations';
import Reports from './pages/Reports';

const ProtectedRoute = ({ element, phaseRequirement }) => {
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    axios.get('http://localhost:3001/api/case-data')
      .then(res => {
        if (res.data.success) {
          const progress = res.data.data.progress;
          console.log(`[ProtectedRoute] Requirement: ${phaseRequirement}, Progress:`, progress);

          let isAllowed = false;
          if (phaseRequirement === 1) isAllowed = true;
          else if (phaseRequirement === 2) isAllowed = progress.phase1;
          else if (phaseRequirement === 3) isAllowed = progress.phase2;
          else isAllowed = true;

          console.log(`[ProtectedRoute] Allowed? ${isAllowed}`);
          setAllowed(isAllowed);
        }
      })
      .catch(err => console.error("ProtectedRoute Error:", err))
      .finally(() => setLoading(false));
  }, [phaseRequirement]);

  if (loading) return <div className="p-10 text-center">Checking permissions...</div>;
  return allowed ? element : <Navigate to="/" replace />;
};

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/regulations" element={<Regulations />} />
          <Route path="/phase1" element={<Phase1 />} />
          <Route path="/phase2" element={<ProtectedRoute element={<Phase2 />} phaseRequirement={2} />} />
          <Route path="/phase3" element={<ProtectedRoute element={<Phase3 />} phaseRequirement={3} />} />
          <Route path="/reports" element={<Reports />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
