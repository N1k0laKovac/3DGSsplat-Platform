import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import AssetDetail from './pages/AssetDetail';
import Search from './pages/Search';
import Upload from './pages/Upload';
import Editor from './pages/Editor';
import Profile from './pages/Profile';
import Favorites from './pages/Favorites';
import AdminPanel from './pages/AdminPanel';
import NotificationCenter from './pages/NotificationCenter';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app-layout">
          <Navbar />
          <main className="app-main">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/search" element={<Search />} />
              <Route path="/asset/:id" element={<AssetDetail />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/editor" element={<Editor />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/user/:id" element={<Profile />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/notifications" element={<NotificationCenter />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
