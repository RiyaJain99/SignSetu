import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Capture from './pages/Capture';

export default function App() {
  return (
    <BrowserRouter>
      <nav className="nav">
        <Link to="/">Lessons</Link>
        <Link to="/capture">Capture</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/capture" element={<Capture />} />
      </Routes>
    </BrowserRouter>
  );
}
