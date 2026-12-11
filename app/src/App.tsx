import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { ModeProvider } from './components/mode';
import Capture from './pages/Capture';
import FamilyLessons from './pages/FamilyLessons';
import Milestones from './pages/Milestones';
import ParentGuide from './pages/ParentGuide';
import PracticeStudio from './pages/PracticeStudio';
import SignDictionary from './pages/SignDictionary';

export default function App() {
  return (
    <ModeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/practice" replace />} />
            <Route path="/practice" element={<PracticeStudio />} />
            <Route path="/lessons" element={<FamilyLessons />} />
            <Route path="/dictionary" element={<SignDictionary />} />
            <Route path="/guide" element={<ParentGuide />} />
            <Route path="/milestones" element={<Milestones />} />
            {/* developer tool: record attempts / tuning clips as landmark JSON */}
            <Route path="/capture" element={<Capture />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ModeProvider>
  );
}
