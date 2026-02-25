
import React, { useState, useEffect } from 'react';

interface PinScreenProps {
  onPinSuccess: (pin: string) => void;
  title?: string;
  errorMessage?: string;
}

const PinScreen: React.FC<PinScreenProps> = ({ onPinSuccess, title = "Unlock Vault", errorMessage }) => {
  const [pin, setPin] = useState('');

  useEffect(() => {
    if (pin.length === 4) {
      // Small delay to let the user see the last dot fill
      const timer = setTimeout(() => {
        onPinSuccess(pin);
        setPin('');
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [pin, onPinSuccess]);

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) setPin(prev => prev + num);
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  return (
    <div className="flex flex-col items-center justify-between min-h-screen bg-m3-surface p-8 animate-md text-m3-onSurface">
      <div className="flex flex-col items-center mt-16 w-full">
        <div className="w-14 h-14 bg-m3-primary text-m3-onPrimary rounded-full flex items-center justify-center mb-6 shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
            <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3A5.25 5.25 0 0012 1.5zm-3.75 5.25a3.75 3.75 0 117.5 0v3H8.25v-3z" clipRule="evenodd" />
          </svg>
        </div>

        <h1 className="text-2xl font-normal mb-2">{title}</h1>
        <p className="text-m3-outline text-sm mb-10 text-center">Protected by AES-256 Encryption</p>

        {errorMessage && (
          <div className="mb-6 text-m3-error animate-pulse font-medium text-sm">
            {errorMessage}
          </div>
        )}

        <div className="flex gap-6 mb-12">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full transition-all duration-200 border border-m3-outline ${
                pin.length > i ? 'bg-m3-primary border-m3-primary scale-110' : 'bg-transparent'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-y-4 gap-x-8 w-full max-w-[320px] mb-12">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
          <button
            key={num}
            onClick={() => handleKeyPress(num)}
            className="w-20 h-20 rounded-full bg-m3-container text-2xl font-medium flex items-center justify-center transition-all active:bg-m3-primary active:text-m3-onPrimary"
          >
            {num}
          </button>
        ))}
        <div />
        <button
          onClick={() => handleKeyPress('0')}
          className="w-20 h-20 rounded-full bg-m3-container text-2xl font-medium flex items-center justify-center transition-all active:bg-m3-primary active:text-m3-onPrimary"
        >
          0
        </button>
        <button
          onClick={handleBackspace}
          className="w-20 h-20 rounded-full flex items-center justify-center text-m3-outline active:text-m3-onSurface"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9.75L14.25 12m0 0l2.25 2.25M14.25 12l2.25-2.25M14.25 12L12 14.25m-2.58 4.92l-6.375-6.375a1.125 1.125 0 010-1.59L9.42 4.83c.211-.211.498-.33.796-.33H19.5a2.25 2.25 0 012.25 2.25v10.5a2.25 2.25 0 01-2.25 2.25h-9.284c-.298 0-.585-.119-.796-.33z" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default PinScreen;
