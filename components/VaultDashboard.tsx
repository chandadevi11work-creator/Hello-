
import React, { useState, useRef } from 'react';
import { VaultVideo } from '../types';
import { DBService } from '../services/dbService';
import { EncryptionService } from '../services/encryptionService';

interface VaultDashboardProps {
  pin: string;
  videos: VaultVideo[];
  onVideosChange: () => void;
  onLogout: () => void;
}

const VaultDashboard: React.FC<VaultDashboardProps> = ({ pin, videos, onVideosChange, onLogout }) => {
  const [isImporting, setIsImporting] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ url: string; name: string } | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [showAndroidCode, setShowAndroidCode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const { data, iv, salt } = await EncryptionService.encrypt(file, pin);
      const newVideo: VaultVideo = {
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type,
        size: file.size,
        encryptedData: data,
        iv,
        salt,
        createdAt: Date.now()
      };
      await DBService.saveVideo(newVideo);
      onVideosChange();
    } catch (err) {
      alert('Encryption failed: ' + (err as Error).message);
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePlay = async (video: VaultVideo) => {
    setIsDecrypting(true);
    try {
      const decryptedData = await EncryptionService.decrypt(video.encryptedData, pin, video.iv, video.salt);
      const blob = new Blob([decryptedData], { type: video.type });
      const url = URL.createObjectURL(blob);
      setActiveVideo({ url, name: video.name });
    } catch (err) {
      alert('Playback failed: Decryption error.');
    } finally {
      setIsDecrypting(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Permanently delete this video?')) {
      await DBService.deleteVideo(id);
      onVideosChange();
    }
  };

  const closePlayer = () => {
    if (activeVideo) {
      URL.revokeObjectURL(activeVideo.url);
      setActiveVideo(null);
    }
  };

  const formatSize = (bytes: number) => {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    while (size > 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  return (
    <div className="min-h-screen bg-m3-surface text-m3-onSurface">
      {/* Top App Bar */}
      <header className="sticky top-0 z-20 bg-m3-surface/95 backdrop-blur-md px-4 h-16 flex items-center justify-between border-b border-m3-container">
        <div className="flex items-center gap-4">
          <button onClick={onLogout} className="p-2 hover:bg-m3-container rounded-full text-m3-outline">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <h1 className="text-xl font-normal">Secure Vault</h1>
        </div>
        <div className="flex gap-2">
           <button 
            onClick={() => setShowAndroidCode(!showAndroidCode)}
            className="p-2 hover:bg-m3-container rounded-full text-m3-primary"
            title="View Android Source"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
            </svg>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="p-4 max-w-5xl mx-auto pb-24">
        {showAndroidCode ? (
          <div className="animate-md bg-m3-container p-6 rounded-3xl font-mono text-sm overflow-x-auto border border-m3-outline/20">
            <h3 className="text-m3-primary mb-4 font-sans text-lg">Android Implementation (Deliverables)</h3>
            <pre className="text-m3-onSurface whitespace-pre-wrap">
{`// build.gradle (Dependencies)
dependencies {
    implementation "androidx.media3:media3-exoplayer:1.2.0"
    implementation "androidx.media3:media3-ui:1.2.0"
    implementation "androidx.security:security-crypto:1.1.0-alpha06"
    implementation "androidx.navigation:navigation-compose:2.7.5"
}

// CryptoManager.kt (Encryption Engine)
class CryptoManager {
    private val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    private fun getKey() = keyStore.getKey("vault_key", null) ?: generateKey()
    
    fun encrypt(data: ByteArray, outputStream: OutputStream) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, getKey())
        outputStream.write(cipher.iv)
        val encryptedData = cipher.doFinal(data)
        outputStream.write(encryptedData)
    }
    
    fun decrypt(inputStream: InputStream): ByteArray {
        val iv = ByteArray(12).also { inputStream.read(it) }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, getKey(), GCMParameterSpec(128, iv))
        return cipher.doFinal(inputStream.readBytes())
    }
}`}
            </pre>
          </div>
        ) : videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-m3-outline opacity-80">
            <div className="w-20 h-20 bg-m3-container rounded-full flex items-center justify-center mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-10 h-10">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
            <p className="text-lg">No videos secured yet</p>
            <p className="text-sm mt-1 text-center max-w-xs">Tap the button below to encrypt and hide videos from your public gallery.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 animate-md">
            {videos.map(video => (
              <div
                key={video.id}
                onClick={() => handlePlay(video)}
                className="group relative bg-m3-container rounded-[24px] overflow-hidden cursor-pointer transition-all active:scale-95 hover:ring-2 hover:ring-m3-primary/30"
              >
                <div className="aspect-square bg-black/40 flex items-center justify-center relative">
                  <div className="absolute inset-0 flex items-center justify-center opacity-40">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-12 h-12">
                      <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="absolute top-2 right-2 bg-m3-surface/80 px-2 py-0.5 rounded-full text-[10px] text-m3-onSurface font-bold border border-m3-outline/20">
                    ENCRYPTED
                  </div>
                </div>
                <div className="p-3">
                  <p className="text-sm font-medium truncate">{video.name}</p>
                  <p className="text-[10px] text-m3-outline mt-0.5">{formatSize(video.size)} • {new Date(video.createdAt).toLocaleDateString()}</p>
                </div>
                
                <button
                  onClick={(e) => handleDelete(video.id, e)}
                  className="absolute bottom-2 right-2 p-1.5 bg-m3-surface/60 hover:bg-m3-error/20 rounded-full text-m3-outline hover:text-m3-error transition-all"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* FAB - Android Style */}
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={isImporting}
        className="fixed bottom-6 right-6 w-14 h-14 bg-m3-primary text-m3-onPrimary rounded-[16px] shadow-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
      >
        {isImporting ? (
          <div className="w-6 h-6 border-2 border-m3-onPrimary border-t-transparent rounded-full animate-spin"></div>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-7 h-7">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        )}
      </button>
      
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileImport}
        accept="video/*"
        className="hidden"
      />

      {/* Media3-style Video Player Overlay */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black animate-md">
          <header className="absolute top-0 left-0 right-0 p-4 flex items-center gap-4 bg-gradient-to-b from-black/80 to-transparent z-10">
            <button onClick={closePlayer} className="p-2 text-white">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
            </button>
            <h2 className="text-white font-medium truncate">{activeVideo.name}</h2>
          </header>
          
          <video
            src={activeVideo.url}
            controls
            autoPlay
            className="w-full h-full object-contain"
          />
        </div>
      )}

      {/* Loading Modal */}
      {(isDecrypting || isImporting) && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-m3-surface/60 backdrop-blur-sm">
          <div className="w-12 h-12 border-[5px] border-m3-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-m3-onSurface font-medium">
            {isDecrypting ? 'Decrypting Secure Content...' : 'Encrypting Private File...'}
          </p>
        </div>
      )}
    </div>
  );
};

export default VaultDashboard;
