import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CharacterCreatePage from './pages/CharacterCreatePage';
import CharacterListPage from './pages/CharacterListPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';

const App: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner size="lg" message="Initializing application..." fullScreen />;
  }

  return (
    <ErrorBoundary>
      <Layout>
        <Routes>
          {/* Public routes */}
          <Route
            path="/login"
            element={
              isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />
            }
          />
          <Route
            path="/register"
            element={
              isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />
            }
          />

          {/* Protected routes */}
          <Route
            path="/dashboard"
            element={
              isAuthenticated ? <DashboardPage /> : <Navigate to="/login" replace />
            }
          />
          <Route
            path="/characters"
            element={
              isAuthenticated ? <CharacterListPage /> : <Navigate to="/login" replace />
            }
          />
           <Route
             path="/characters/create"
             element={
               isAuthenticated ? <CharacterCreatePage /> : <Navigate to="/login" replace />
             }
           />
           <Route
             path="/characters/:characterId"
             element={
               isAuthenticated ? <ChatPage /> : <Navigate to="/login" replace />
             }
           />
           <Route
             path="/profile"
             element={
               isAuthenticated ? <ProfilePage /> : <Navigate to="/login" replace />
             }
           />

          {/* Default redirect */}
          <Route
            path="/"
            element={
              <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
            }
          />

          {/* Catch all */}
          <Route
            path="*"
            element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />}
          />
        </Routes>
      </Layout>
    </ErrorBoundary>
  );
};

export default App;