import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout, { SignInGate } from './components/Layout';
import { ModeProvider } from './components/mode';
import Capture from './pages/Capture';
import Family from './pages/Family';
import Fingerspell from './pages/Fingerspell';
import Grammar from './pages/Grammar';
import Learn from './pages/Learn';
import Login from './pages/Login';
import Progress from './pages/Progress';
import Quiz from './pages/Quiz';
import ParentGuide from './pages/ParentGuide';
import PracticeStudio from './pages/PracticeStudio';
import SignDictionary from './pages/SignDictionary';
import Sentences from './pages/Sentences';

export default function App() {
  return (
    <ModeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<SignInGate><Layout /></SignInGate>}>
            <Route path="/" element={<Navigate to="/learn" replace />} />
            <Route path="/practice" element={<PracticeStudio />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/lessons" element={<Navigate to="/learn" replace />} />
            <Route path="/dictionary" element={<SignDictionary />} />
            <Route path="/guide" element={<ParentGuide />} />
            <Route path="/spell" element={<Fingerspell />} />
            <Route path="/sentences" element={<Sentences />} />
            <Route path="/grammar" element={<Grammar />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/login" element={<Login />} />
            <Route path="/family" element={<Family />} />
            <Route path="/milestones" element={<Navigate to="/progress" replace />} />
            {/* developer tool: record attempts / tuning clips as landmark JSON */}
            <Route path="/capture" element={<Capture />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ModeProvider>
  );
}
