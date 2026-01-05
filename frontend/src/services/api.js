/**
 * AWS Media Hub - API Service Layer
 * Handles all communication with the Go Lambda backend
 */

const API_ENDPOINT = process.env.REACT_APP_API_ENDPOINT || 'https://kcynhi0fr1.execute-api.us-east-2.amazonaws.com/new';
const CLOUDFRONT_DOMAIN = process.env.REACT_APP_CLOUDFRONT_DOMAIN || 'd2ufs6yhgycudn.cloudfront.net';

/**
 * Fetches all available videos from the Lambda backend
 * @returns {Promise<Array>} List of video objects with URLs and metadata
 */
export async function fetchVideos() {
  try {
    const response = await fetch(`${API_ENDPOINT}/list`, {
      method: 'GET',
      mode: 'cors',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    // Handle both array response and object with videos property
    if (Array.isArray(data)) {
      return data;
    }
    
    return data.videos || [];
  } catch (error) {
    console.error('Error fetching videos:', error);
    throw error;
  }
}

/**
 * Gets a presigned URL for uploading a video to S3
 * @param {string} filename - Name of the file to upload
 * @param {string} contentType - MIME type of the video
 * @returns {Promise<Object>} Object containing the presigned upload URL
 */
export async function getPresignedUploadUrl(filename, contentType) {
  const url = new URL(`${API_ENDPOINT}/presign`);
  url.searchParams.append('filename', filename);
  url.searchParams.append('contenttype', contentType);

  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to get presigned URL: ${response.status} - ${errorText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting presigned URL:', error);
    throw error;
  }
}

/**
 * Uploads a video file directly to S3 using a presigned URL
 * @param {File} file - The video file to upload
 * @param {Function} onProgress - Optional callback for upload progress
 * @returns {Promise<boolean>} True if upload succeeded
 */
export async function uploadVideo(file, onProgress) {
  // Get presigned URL from Lambda backend
  const { url, upload_url } = await getPresignedUploadUrl(file.name, file.type);
  const uploadUrl = upload_url || url;

  // Upload directly to S3
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        const percentComplete = Math.round((event.loaded / event.total) * 100);
        onProgress(percentComplete);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(true);
      } else {
        reject(new Error(`Upload failed with status: ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Upload failed due to network error'));
    });

    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.send(file);
  });
}

/**
 * Deletes a video from S3
 * @param {string} videoUrl - Full URL of the video to delete
 * @returns {Promise<boolean>} True if deletion succeeded
 */
export async function deleteVideo(videoUrl) {
  try {
    const response = await fetch(
      `${API_ENDPOINT}/delete?videoUrl=${encodeURIComponent(videoUrl)}`,
      {
        method: 'DELETE',
        mode: 'cors',
      }
    );

    if (!response.ok) {
      throw new Error(`Delete failed with status: ${response.status}`);
    }

    return true;
  } catch (error) {
    console.error('Error deleting video:', error);
    throw error;
  }
}

/**
 * Gets a signed streaming URL for a video (with analytics)
 * @param {string} videoId - ID of the video to stream
 * @returns {Promise<Object>} Stream response with URL and metadata
 */
export async function getStreamUrl(videoId) {
  try {
    const response = await fetch(`${API_ENDPOINT}/stream?video_id=${videoId}`, {
      method: 'GET',
      mode: 'cors',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get stream URL: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting stream URL:', error);
    throw error;
  }
}

/**
 * Extracts video filename from CloudFront URL
 * @param {string} url - Full CloudFront URL
 * @returns {string} Video filename
 */
export function getVideoNameFromUrl(url) {
  try {
    const urlObj = new URL(url);
    const path = urlObj.pathname;
    const filename = path.split('/').pop();
    // Remove timestamp prefix if present (format: YYYYMMDDHHMMSS-uuid-filename)
    const parts = filename.split('-');
    if (parts.length > 2) {
      return parts.slice(2).join('-');
    }
    return filename;
  } catch {
    return url;
  }
}

/**
 * Configuration object for external use
 */
export const config = {
  apiEndpoint: API_ENDPOINT,
  cloudFrontDomain: CLOUDFRONT_DOMAIN,
  region: process.env.REACT_APP_AWS_REGION || 'us-east-2',
};

