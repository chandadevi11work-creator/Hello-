
import React, { useState, useEffect, useCallback } from 'react';
import { AppState, VaultVideo } from './types';
import { DBService } from './services/dbService';
import PinScreen from './components/PinScreen';
import VaultDashboard from './components/VaultDashboard';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.LOCKED);
  const [userPin, setUserPin] = useState<string>('');
  const [storedVideos, setStoredVideos] = useState<VaultVideo[]>([]);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  const initApp = useCallback(async () => {
    try {
      const pin = await DBService.getPin();
      if (!pin) {
        setAppState(AppState.SETUP_PIN);
      } else {
        setAppState(AppState.LOCKED);
      }
    } catch (err) {
      console.error('Failed to init app:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initApp();
  }, [initApp]);

  const loadVideos = async () => {
    try {
      const vids = await DBService.getAllVideos();
      setStoredVideos(vids.sort((a, b) => b.createdAt - a.createdAt));
    } catch (err) {
      console.error('Failed to load videos:', err);
    }
  };

  const handlePinSubmit = async (pin: string) => {
    setError('');
    
    if (appState === AppState.SETUP_PIN) {
      await DBService.savePin(pin);
      setUserPin(pin);
      setAppState(AppState.UNLOCKED);
      loadVideos();
    } else if (appState === AppState.LOCKED) {
      const storedPin = await DBService.getPin();
      if (pin === storedPin) {
        setUserPin(pin);
        setAppState(AppState.UNLOCKED);
        loadVideos();
      } else {
        setError('Incorrect PIN. Please try again.');
      }
    }
  };

  const handleLogout = () => {
    setUserPin('');
    setAppState(AppState.LOCKED);
    setStoredVideos([]);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-slate-500 font-medium">Securing Vault...</p>
      </div>
    );
  }

  switch (appState) {
    case AppState.SETUP_PIN:
      return (
        <PinScreen 
          title="Create Vault PIN" 
          onPinSuccess={handlePinSubmit} 
        />
      );
    case AppState.LOCKED:
      return (
        <PinScreen 
          onPinSuccess={handlePinSubmit} 
          errorMessage={error}
        />
      );
    case AppState.UNLOCKED:
      return (
        <VaultDashboard 
          pin={userPin}
          videos={storedVideos}
          onVideosChange={loadVideos}
          onLogout={handleLogout}
        />
      );
    default:
      return null;
  }
};

export default App;
