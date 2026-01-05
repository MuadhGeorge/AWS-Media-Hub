import React, { useRef, useState } from 'react';
import { uploadVideo } from '../services/api';

/**
 * UploadButton Component
 * Handles video file selection and upload to S3
 */
const UploadButton = ({ onUploadComplete, onUploadError }) => {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const ALLOWED_TYPES = [
    'video/mp4',
    'video/quicktime',
    'video/3gpp',
    'video/webm',
    'video/ogg',
  ];

  const handleFileSelect = async (file) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      onUploadError?.('Invalid file type. Supported formats: MP4, MOV, 3GP, WebM, OGG');
      return;
    }

    // 500MB limit
    const MAX_SIZE = 500 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      onUploadError?.('File too large. Maximum size is 500MB.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      await uploadVideo(file, (progress) => {
        setUploadProgress(progress);
      });
      
      onUploadComplete?.();
    } catch (error) {
      console.error('Upload failed:', error);
      onUploadError?.(error.message || 'Upload failed');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    handleFileSelect(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelect(file);
  };

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/3gpp,video/webm,video/ogg"
        onChange={handleInputChange}
        className="hidden"
        disabled={isUploading}
      />

      <div
        onClick={() => !isUploading && fileInputRef.current?.click()}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`
          relative w-full p-6 rounded-xl border-2 border-dashed
          transition-all duration-300 cursor-pointer
          ${isUploading 
            ? 'border-aws-orange bg-aws-orange/10 cursor-wait' 
            : dragActive
              ? 'border-stream-teal bg-stream-teal/10'
              : 'border-white/20 hover:border-aws-orange/50 bg-white/5 hover:bg-aws-orange/5'
          }
        `}
      >
        {isUploading ? (
          <div className="text-center">
            <div className="relative w-20 h-20 mx-auto mb-4">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-white/10"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  className="text-aws-orange transition-all duration-300"
                  strokeDasharray={`${uploadProgress * 2.51327} 251.327`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-white">
                {uploadProgress}%
              </span>
            </div>
            <p className="text-white font-display">Uploading to S3...</p>
            <p className="text-white/50 text-sm mt-1 font-mono">via presigned URL</p>
          </div>
        ) : (
          <div className="text-center">
            <div className={`
              w-16 h-16 mx-auto mb-4 rounded-full 
              bg-gradient-to-br from-aws-orange/20 to-stream-teal/20
              flex items-center justify-center
              transition-transform duration-300
              ${dragActive ? 'scale-110' : 'group-hover:scale-105'}
            `}>
              <svg 
                className={`w-8 h-8 transition-colors duration-300 ${dragActive ? 'text-stream-teal' : 'text-aws-orange'}`} 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <p className="text-white font-display font-medium">
              {dragActive ? 'Drop video here' : 'Upload Video'}
            </p>
            <p className="text-white/50 text-sm mt-1">
              Drag & drop or click to browse
            </p>
            <div className="flex items-center justify-center gap-2 mt-3">
              {['MP4', 'MOV', 'WebM'].map((format) => (
                <span key={format} className="px-2 py-0.5 bg-white/10 rounded text-xs text-white/60 font-mono">
                  {format}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadButton;

