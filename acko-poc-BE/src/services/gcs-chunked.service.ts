import { Storage } from '@google-cloud/storage';
import axios from 'axios';
import { Readable } from 'stream';
import config from '../config';
import logger from '../utils/logger';

// Initialize the Storage client with credentials path
const storage = new Storage();

// const storage = new Storage({
//   keyFilename: config.gcs.credentialsPath,
//   projectId: undefined, // Will be auto-detected from credentials file
// });

/**
 * Transfers a file from a source URL to Google Cloud Storage using chunked download approach
 * @param sourceUrl The URL to download the file from
 * @param destinationFilename The destination path in GCS (e.g., "room_id/session_id/recording.mp4")
 * @param maxRetries Maximum number of retry attempts (default: 5)
 * @returns Promise<void> Resolves when transfer completes successfully
 */
export async function transferUrlToGcs(
  sourceUrl: string, 
  destinationFilename: string, 
  maxRetries: number = 5
): Promise<void> {
  let attempt = 0;
  
  while (attempt <= maxRetries) {
    try {
      await performChunkedTransfer(sourceUrl, destinationFilename, attempt);
      return; // Success - exit retry loop
    } catch (error) {
      attempt++;
      
      if (attempt > maxRetries) {
        logger.error(`Transfer failed after ${maxRetries} retries for ${destinationFilename}`);
        throw error;
      }
      
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Exponential backoff, max 10s
      logger.warn(`Transfer attempt ${attempt} failed for ${destinationFilename}, retrying in ${delay}ms...`);
      logger.warn(error);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

/**
 * Performs chunked transfer to avoid streaming issues
 */
async function performChunkedTransfer(sourceUrl: string, destinationFilename: string, attempt: number): Promise<void> {
  logger.info(`Starting chunked transfer from URL to GCS at: ${destinationFilename} (attempt ${attempt + 1})`);
  
  const headResponse = await axios.head(sourceUrl, { timeout: 30000 });
  const fileSize = parseInt(headResponse.headers['content-length'] || '0');
  
  logger.info(`File size: ${fileSize} bytes for ${destinationFilename}`);
  
  // Allow 0-byte files for transcripts (empty transcripts are valid)
  if (fileSize < 0) {
    throw new Error('Unable to determine file size');
  }
  
  const bucket = storage.bucket(config.gcs.bucketName);
  const file = bucket.file(destinationFilename);
  
  // Use simple upload for reliability
  const uploadStream = file.createWriteStream({
    metadata: {
      cacheControl: 'public, max-age=31536000',
      contentType: getContentType(destinationFilename),
    },
    resumable: false, // Force simple upload
    timeout: 300000, // 5 minutes
  });
  
  return new Promise((resolve, reject) => {
    uploadStream.on('finish', () => {
      logger.info(`Successfully transferred file to GCS: ${destinationFilename} (attempt ${attempt + 1})`);
      resolve();
    });
    
    uploadStream.on('error', (error) => {
      logger.error(`GCS upload error for ${destinationFilename} (attempt ${attempt + 1}):`);
      logger.error(error);
      reject(new Error(`GCS upload failed: ${error.message}`));
    });
    
    // Handle 0-byte files (empty transcripts)
    if (fileSize === 0) {
      logger.info(`File is empty (0 bytes), creating empty file in GCS: ${destinationFilename}`);
      uploadStream.end();
      return;
    }
    
    // Download file in chunks and write to upload stream
    downloadInChunks(sourceUrl, fileSize, uploadStream)
      .catch(reject);
  });
}

/**
 * Downloads file in chunks to avoid connection timeouts
 */
async function downloadInChunks(url: string, totalSize: number, uploadStream: any): Promise<void> {
  const chunkSize = 1024 * 1024; // 1MB chunks
  let downloadedBytes = 0;
  
  while (downloadedBytes < totalSize) {
    const start = downloadedBytes;
    const end = Math.min(downloadedBytes + chunkSize - 1, totalSize - 1);
    
    logger.info(`Downloading chunk ${start}-${end} of ${totalSize}`);
    
    try {
      const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream',
        headers: {
          'Range': `bytes=${start}-${end}`,
          'User-Agent': 'HMS-GCS-Transfer/1.0',
        },
        timeout: 60000, // 1 minute per chunk
      });
      
      // Pipe this chunk to the upload stream
      await new Promise<void>((resolve, reject) => {
        let chunkBytes = 0;
        
        response.data.on('data', (chunk: Buffer) => {
          chunkBytes += chunk.length;
          uploadStream.write(chunk);
        });
        
        response.data.on('end', () => {
          logger.info(`Chunk complete: ${chunkBytes} bytes`);
          downloadedBytes = end + 1;
          resolve();
        });
        
        response.data.on('error', (error: Error) => {
          logger.error(`Chunk download error:`);
          logger.error(error);
          reject(error);
        });
      });
      
      // Progress logging
      const progress = ((downloadedBytes / totalSize) * 100).toFixed(1);
      logger.info(`Download progress: ${progress}% (${downloadedBytes}/${totalSize} bytes)`);
      
    } catch (error) {
      logger.error(`Failed to download chunk ${start}-${end}:`);
      logger.error(error);
      throw error;
    }
  }
  
  // Close the upload stream
  uploadStream.end();
}

/**
 * Uploads text content directly to Google Cloud Storage
 * @param textContent The text content to upload
 * @param destinationFilename The destination path in GCS (e.g., "room_id/session_id/transcript.txt")
 * @param maxRetries Maximum number of retry attempts (default: 5)
 * @returns Promise<string> Resolves with the GCS path when upload completes successfully
 */
export async function uploadTextToGcs(
  textContent: string,
  destinationFilename: string,
  maxRetries: number = 5
): Promise<string> {
  // Validate inputs
  if (!textContent || typeof textContent !== 'string') {
    throw new Error('Text content must be a non-empty string');
  }
  
  if (!destinationFilename || typeof destinationFilename !== 'string') {
    throw new Error('Destination filename must be a non-empty string');
  }

  // Normalize the path (remove leading slashes, ensure proper format)
  const normalizedPath = destinationFilename.replace(/^\/+/, '').trim();
  if (!normalizedPath) {
    throw new Error('Invalid destination filename');
  }

  let attempt = 0;
  
  while (attempt <= maxRetries) {
    try {
      await performTextUpload(textContent, normalizedPath, attempt);
      logger.info(`Successfully uploaded text to GCS: ${normalizedPath}`);
      return normalizedPath;
    } catch (error) {
      attempt++;
      
      if (attempt > maxRetries) {
        logger.error(`Text upload failed after ${maxRetries} retries for ${normalizedPath}`);
        throw error;
      }
      
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Exponential backoff, max 10s
      logger.warn(`Text upload attempt ${attempt} failed for ${normalizedPath}, retrying in ${delay}ms...`);
      logger.warn(error);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  // This should never be reached, but TypeScript needs it
  throw new Error('Text upload failed after all retries');
}

/**
 * Performs the actual text upload to GCS
 */
async function performTextUpload(
  textContent: string,
  destinationFilename: string,
  attempt: number
): Promise<void> {
  logger.info(`Starting text upload to GCS at: ${destinationFilename} (attempt ${attempt + 1})`);
  
  const textBuffer = Buffer.from(textContent, 'utf-8');
  const fileSize = textBuffer.length;
  
  logger.info(`Text size: ${fileSize} bytes for ${destinationFilename}`);
  
  const bucket = storage.bucket(config.gcs.bucketName);
  const file = bucket.file(destinationFilename);
  
  // Use simple upload for text files
  return new Promise((resolve, reject) => {
    const uploadStream = file.createWriteStream({
      metadata: {
        cacheControl: 'public, max-age=31536000',
        contentType: getContentType(destinationFilename),
      },
      resumable: false, // Force simple upload for text files
      timeout: 300000, // 5 minutes
    });
    
    uploadStream.on('finish', () => {
      logger.info(`Successfully uploaded text to GCS: ${destinationFilename} (attempt ${attempt + 1})`);
      resolve();
    });
    
    uploadStream.on('error', (error) => {
      logger.error(`GCS text upload error for ${destinationFilename} (attempt ${attempt + 1}):`);
      logger.error(error);
      reject(new Error(`GCS text upload failed: ${error.message}`));
    });
    
    // Handle empty text (0-byte files are valid)
    if (fileSize === 0) {
      logger.info(`Text is empty (0 bytes), creating empty file in GCS: ${destinationFilename}`);
      uploadStream.end();
      return;
    }
    
    // Write the text buffer to the upload stream
    uploadStream.write(textBuffer);
    uploadStream.end();
  });
}

/**
 * Determines the content type based on file extension
 */
function getContentType(filename: string): string {
  const ext = filename.toLowerCase().split('.').pop();
  
  switch (ext) {
    case 'mp4':
      return 'video/mp4';
    case 'txt':
      return 'text/plain';
    case 'json':
      return 'application/json';
    case 'mp3':
      return 'audio/mpeg';
    case 'wav':
      return 'audio/wav';
    default:
      return 'application/octet-stream';
  }
}