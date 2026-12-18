import Flow from '@flowjs/flow.js';
import { API_BASE_URL, SESSION_EXPIRED_MESSAGE, expireSession } from './api';

const CHUNK_SIZE = 1.5 * 1024 * 1024; // 1.5MB

/**
 * Upload file to backend in chunks using Flow.js. Reject if upload fails.
 */
export const uploadInChunks = (file) =>
    new Promise((resolve, reject) => {
    const flow = new Flow({
        target: `${API_BASE_URL}/gallery/uploads/chunk`,
        chunkSize: CHUNK_SIZE,
        forceChunkSize: true,          
        simultaneousUploads: 1,        
        testChunks: false,             
        generateUniqueIdentifier: () => crypto.randomUUID(),
        permanentErrors: [400, 404, 413, 415, 422, 500, 501],
        headers: () => {
            const token = localStorage.getItem('token');
            return token
                ? { Accept: 'application/json', Authorization: `Bearer ${token}` }
                : { Accept: 'application/json' };
        },
    });

    flow.on('fileSuccess', (_file, message) => {
        try {
            resolve(JSON.parse(message).path);
        } catch {
            reject(new Error('Unexpected response from the upload server'));
        }
    });

    flow.on('fileError', (_file, message, chunk) => {
        // Flow.js sends its own requests, so apiClient never sees this 401.
        if (chunk?.xhr?.status === 401) {
            expireSession();
            reject(new Error(SESSION_EXPIRED_MESSAGE));
            return;
        }

        let error = 'Image upload failed';
        try {
            error = JSON.parse(message).message || error;
        } catch {
            // Keep the generic message if response isn't JSON
        }
        reject(new Error(error));
    });

    flow.addFile(file);
    if (flow.files.length === 0) {
        reject(new Error('Image could not be added for upload'));
        return;
    }
    
    flow.upload();
  });

  /**
   * Convert gallery form's FormData into a JSON object.
   */
    export const prepareGalleryPayload = async (formData) => {
    const payload = { photoUrls: [] };

    for (const [key, value] of formData.entries()) {
        const isFile = value instanceof Blob;

        if (key === 'photos' || key === 'photoUrls') {
            payload.photoUrls.push(isFile ? await uploadInChunks(value) : value);
        } else if (key === 'catalogThumbnail') {
            payload.catalogThumbnail = isFile ? await uploadInChunks(value) : value;
        } else {
            payload[key] = value;
        }
    }

    return payload;
};
