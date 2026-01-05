import React, { useState, useEffect, useCallback } from 'react';
import VideoPlayer from './components/VideoPlayer';
import VideoCard from './components/VideoCard';
import UploadButton from './components/UploadButton';
import { fetchVideos, deleteVideo } from './services/api';
import './App.css';

/**
 * AWS Media Hub - Main Application Component
 * 
 * Architecture:
 * React Frontend → Go Lambda (validates & signs URL) → CloudFront (delivers content from S3)
 */
function App() {
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadVideos = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchVideos();
      setVideos(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch videos:', err);
      setError('Failed to load videos. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  const handleVideoSelect = (videoUrl) => {
    setSelectedVideo(videoUrl);
  };

  const handleVideoDelete = async (videoUrl) => {
    try {
      await deleteVideo(videoUrl);
      setVideos((prev) => prev.filter((url) => url !== videoUrl));
      if (selectedVideo === videoUrl) {
        setSelectedVideo(null);
      }
      showNotification('Video deleted successfully', 'success');
    } catch (err) {
      showNotification('Failed to delete video', 'error');
      throw err;
    }
  };

  const handleUploadComplete = () => {
    showNotification('Video uploaded successfully!', 'success');
    loadVideos();
  };

  const handleUploadError = (message) => {
    showNotification(message, 'error');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-aws-dark via-aws-squid to-aws-dark bg-mesh">
      {/* Header */}
      <header className="relative border-b border-white/10 backdrop-blur-md bg-aws-dark/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-aws-orange to-stream-teal p-[2px] animate-glow">
                <div className="w-full h-full rounded-[10px] bg-aws-dark flex items-center justify-center">
                  <svg className="w-6 h-6 text-aws-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-display font-bold text-white">
                  AWS Media Hub
                </h1>
                <p className="text-sm text-white/50 font-mono">
                  Serverless Video Streaming Platform
                </p>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-6">
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                <span className="text-white/60 font-mono">99.9% Uptime</span>
              </div>
              <div className="h-6 w-px bg-white/20"></div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-stream-teal" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="text-white/60 text-sm font-mono">40% Faster Delivery</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Notification Toast */}
      {notification && (
        <div className={`
          fixed top-24 right-4 z-50 px-6 py-3 rounded-xl shadow-2xl
          animate-slide-up font-display
          ${notification.type === 'success' 
            ? 'bg-green-500/90 text-white' 
            : notification.type === 'error'
              ? 'bg-red-500/90 text-white'
              : 'bg-aws-orange/90 text-white'
          }
        `}>
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : notification.type === 'error' ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            {notification.message}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Video Player Section */}
          <div className="lg:col-span-2 space-y-6">
            <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <VideoPlayer src={selectedVideo} />
            </div>

            {/* Architecture Info */}
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <h2 className="text-lg font-display font-semibold text-white mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-aws-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                Serverless Architecture
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
                <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-lg">
                  <span className="w-3 h-3 rounded-full bg-blue-400"></span>
                  <span className="text-white/80 font-mono">React Frontend</span>
                </div>
                <svg className="w-4 h-4 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
                <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-lg">
                  <span className="w-3 h-3 rounded-full bg-aws-orange"></span>
                  <span className="text-white/80 font-mono">Go Lambda</span>
                </div>
                <svg className="w-4 h-4 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
                <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-lg">
                  <span className="w-3 h-3 rounded-full bg-stream-teal"></span>
                  <span className="text-white/80 font-mono">CloudFront + S3</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - Upload & Video List */}
          <div className="space-y-6">
            {/* Upload Section */}
            <div className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <UploadButton 
                onUploadComplete={handleUploadComplete}
                onUploadError={handleUploadError}
              />
            </div>

            {/* Video Library */}
            <div className="animate-fade-in" style={{ animationDelay: '0.4s' }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-display font-semibold text-white flex items-center gap-2">
                  <svg className="w-5 h-5 text-aws-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  Video Library
                </h2>
                <button
                  onClick={loadVideos}
                  disabled={isLoading}
                  className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
                  title="Refresh"
                >
                  <svg className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>

              {/* Video Grid */}
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1 custom-scrollbar">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 text-white/50">
                    <div className="w-10 h-10 border-2 border-aws-orange/30 border-t-aws-orange rounded-full animate-spin mb-4"></div>
                    <p className="font-mono text-sm">Loading videos...</p>
                  </div>
                ) : error ? (
                  <div className="text-center py-12">
                    <svg className="w-12 h-12 mx-auto text-red-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <p className="text-red-300 mb-4">{error}</p>
                    <button
                      onClick={loadVideos}
                      className="px-4 py-2 bg-aws-orange hover:bg-aws-orange/80 text-white rounded-lg font-display transition-colors"
                    >
                      Try Again
                    </button>
                  </div>
                ) : videos.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="w-16 h-16 mx-auto text-white/20 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                    </svg>
                    <p className="text-white/40 font-display">No videos yet</p>
                    <p className="text-white/30 text-sm mt-1">Upload your first video to get started</p>
                  </div>
                ) : (
                  videos.map((videoUrl, index) => (
                    <div 
                      key={videoUrl} 
                      className="animate-slide-up"
                      style={{ animationDelay: `${0.1 * index}s` }}
                    >
                      <VideoCard
                        videoUrl={videoUrl}
                        isSelected={selectedVideo === videoUrl}
                        onSelect={handleVideoSelect}
                        onDelete={handleVideoDelete}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-sm text-white/50">
              <span className="font-mono">AWS Media Hub</span>
              <span className="hidden sm:inline">•</span>
              <span className="font-mono">Built with Go + React</span>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <img src="https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg" alt="AWS" className="h-4 opacity-60" />
                <span className="text-white/40 text-xs font-mono">S3 + CloudFront + Lambda</span>
              </div>
            </div>
          </div>
          
          {/* Professional Signature */}
          <div className="mt-6 pt-6 border-t border-white/5">
            <div className="text-center">
              <p className="text-xs text-slate-500 font-mono">
                © {new Date().getFullYear()} Designed & Architected by <span className="text-slate-400 font-medium">Muadh George</span>
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

