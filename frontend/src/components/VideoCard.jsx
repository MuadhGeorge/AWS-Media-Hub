import React, { useState } from 'react';
import { getVideoNameFromUrl } from '../services/api';

/**
 * VideoCard Component
 * Displays a video thumbnail with metadata and actions
 */
const VideoCard = ({ videoUrl, isSelected, onSelect, onDelete }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const videoName = getVideoNameFromUrl(videoUrl);
  const displayName = decodeURIComponent(videoName).replace(/\.[^/.]+$/, '');

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!showDeleteConfirm) {
      setShowDeleteConfirm(true);
      return;
    }

    setIsDeleting(true);
    try {
      await onDelete(videoUrl);
    } catch (error) {
      console.error('Delete failed:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleCancelDelete = (e) => {
    e.stopPropagation();
    setShowDeleteConfirm(false);
  };

  return (
    <div
      className={`
        relative group rounded-xl overflow-hidden cursor-pointer
        transition-all duration-300 ease-out
        ${isSelected 
          ? 'ring-2 ring-aws-orange shadow-lg shadow-aws-orange/20 scale-[1.02]' 
          : 'hover:ring-1 hover:ring-white/20 hover:shadow-lg hover:shadow-black/30'
        }
      `}
      onClick={() => onSelect(videoUrl)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setShowDeleteConfirm(false);
      }}
    >
      {/* Video Thumbnail */}
      <div className="relative aspect-video bg-gradient-to-br from-aws-squid to-aws-dark">
        <video
          className="w-full h-full object-cover"
          src={videoUrl}
          preload="metadata"
          muted
          playsInline
        >
          <source src={videoUrl} />
        </video>

        {/* Play icon overlay */}
        <div className={`
          absolute inset-0 flex items-center justify-center
          bg-black/40 transition-opacity duration-200
          ${isHovered && !showDeleteConfirm ? 'opacity-100' : 'opacity-0'}
        `}>
          <div className="w-14 h-14 rounded-full bg-aws-orange/90 flex items-center justify-center shadow-lg">
            <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
        </div>

        {/* Selected indicator */}
        {isSelected && (
          <div className="absolute top-3 left-3">
            <div className="px-2 py-1 bg-aws-orange rounded-md text-xs font-bold text-white shadow-lg flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
              NOW PLAYING
            </div>
          </div>
        )}
      </div>

      {/* Video Info Bar */}
      <div className="relative bg-aws-squid/90 backdrop-blur-sm p-3">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0 mr-2">
            <h3 className="text-white font-display font-medium text-sm truncate">
              {displayName || 'Untitled Video'}
            </h3>
            <p className="text-white/40 text-xs font-mono mt-0.5 flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
              </svg>
              CloudFront CDN
            </p>
          </div>

          {/* Delete Button */}
          <div className={`transition-opacity duration-200 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
            {showDeleteConfirm ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="p-1.5 bg-red-600 hover:bg-red-500 rounded-md transition-colors disabled:opacity-50"
                  title="Confirm delete"
                >
                  {isDeleting ? (
                    <svg className="w-4 h-4 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
                <button
                  onClick={handleCancelDelete}
                  className="p-1.5 bg-white/10 hover:bg-white/20 rounded-md transition-colors"
                  title="Cancel"
                >
                  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <button
                onClick={handleDelete}
                className="p-1.5 bg-red-600/80 hover:bg-red-500 rounded-md transition-colors"
                title="Delete video"
              >
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCard;

