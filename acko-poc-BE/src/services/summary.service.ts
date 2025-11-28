import { GoogleGenerativeAI } from '@google/generative-ai';
import axios from 'axios';
import config from '../config';
import logger from '../utils/logger';
import { updateCallSummary } from './firebase.service';

// Initialize the Google Generative AI client
const genAI = new GoogleGenerativeAI(config.gemini.apiKey || '');

/**
 * Generates a general summary from transcript text using Google Generative AI (Gemini)
 * @param transcriptText The transcript text content
 * @param sessionId Optional session ID to save the summary to Firebase
 * @returns Promise<string> The generated summary
 */
export async function generateSummaryFromText(transcriptText: string, sessionId?: string): Promise<string> {
  try {
    logger.info(`Generating summary from transcript text (${transcriptText.length} characters)`);
    
    // Handle empty transcripts (short calls)
    if (!transcriptText || transcriptText.trim().length < 10) {
      logger.warn('Transcript text is too short or empty, skipping summary generation');
      const emptySummary = '**Call Summary**\n\nNo transcript available. Call was too short or no speech was detected.';
      
      // Save empty summary to Firebase if sessionId is provided
      if (sessionId) {
        try {
          await updateCallSummary(sessionId, emptySummary);
          logger.info(`Saved empty summary to Firebase for session: ${sessionId}`);
        } catch (firebaseError) {
          logger.error(`Failed to save empty summary to Firebase for session: ${sessionId}`);
          logger.error(firebaseError);
        }
      }
      
      return emptySummary;
    }
    
    // Step 1: Initialize the Gemini model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    // Step 2: Create a comprehensive prompt template for transcript summarization
    const prompt = `Please provide a comprehensive summary of the following transcript in a clean, well-structured JSON format. Use the following structure for your response:

{
  "mainTopic": "Brief description of the main topic discussed",
  "keyPoints": [
    "First key point discussed",
    "Second key point discussed", 
    "Third key point discussed"
  ],
  "decisions": [
    "Important decision 1",
    "Important decision 2"
  ],
  "actionItems": [
    "Action item 1",
    "Action item 2"
  ],
  "summary": "A concise 2-3 sentence summary of the entire conversation"
}

If there are no decisions made, return an empty array for "decisions".
If there are no action items, return an empty array for "actionItems".
Keep all text clean and professional without excessive formatting or special characters.

Transcript:

${transcriptText}`;
    
    logger.info('Sending transcript to Gemini for summarization...');
    
    // Step 3: Send the prompt to Gemini
    const result = await model.generateContent(prompt);
    let summary = result.response.text();
    
    // Step 4: Try to parse and validate JSON response
    try {
      // Remove any markdown code block formatting if present
      const cleanSummary = summary.replace(/```json\n?|\n?```/g, '').trim();
      const parsedSummary = JSON.parse(cleanSummary);
      
      // Validate the structure
      if (parsedSummary.mainTopic && parsedSummary.keyPoints && Array.isArray(parsedSummary.keyPoints)) {
        // Format as a nice readable summary
        summary = formatSummaryForDisplay(parsedSummary);
        logger.info('Successfully parsed and formatted structured summary');
      } else {
        logger.warn('AI response did not match expected JSON structure, using raw response');
      }
    } catch (parseError) {
      logger.warn('Could not parse AI response as JSON, using raw response');
      logger.warn(parseError);
    }
    
    // Step 5: Log the generated summary
    logger.info('Generated summary:');
    logger.info(summary);
    
    // Step 6: Save to Firebase if sessionId is provided
    if (sessionId) {
      try {
        await updateCallSummary(sessionId, summary);
        logger.info(`Successfully saved summary to Firebase for session: ${sessionId}`);
      } catch (firebaseError) {
        logger.error(`Failed to save summary to Firebase for session: ${sessionId}`);
        logger.error(firebaseError);
        // Don't throw here - we still want to return the summary even if Firebase fails
      }
    }
    
    // Step 7: Return the generated summary
    return summary;
    
  } catch (error) {
    logger.error('Failed to generate summary from transcript text:');
    logger.error(error);
    
    if (error instanceof Error) {
      throw new Error(`Failed to generate summary: ${error.message}`);
    } else {
      throw new Error('Unknown error occurred while generating summary');
    }
  }
}

/**
 * Generates a general summary from a transcript URL using Google Generative AI (Gemini)
 * @param transcriptUrl The presigned URL containing the transcript text
 * @param sessionId Optional session ID to save the summary to Firebase
 * @returns Promise<string> The generated summary
 */
export async function generateSummaryFromTranscriptUrl(transcriptUrl: string, sessionId?: string): Promise<string> {
  try {
    logger.info(`Fetching transcript from URL: ${transcriptUrl}`);
    
    // Step 1: Fetch the transcript text from the presigned URL
    const response = await axios.get(transcriptUrl, {
      timeout: 30000, // 30 second timeout
      headers: {
        'Accept': 'text/plain, text/html, */*'
      }
    });
    
    const transcriptText = response.data;
    
    // Use the new generateSummaryFromText function
    return await generateSummaryFromText(transcriptText, sessionId);
    
  } catch (error) {
    logger.error('Failed to generate summary from transcript URL:');
    logger.error(error);
    
    // Re-throw with more context
    if (axios.isAxiosError(error)) {
      throw new Error(`Failed to fetch transcript: ${error.message}`);
    } else if (error instanceof Error) {
      throw new Error(`Failed to generate summary: ${error.message}`);
    } else {
      throw new Error('Unknown error occurred while generating summary');
    }
  }
}

/**
 * Formats the parsed summary object into a nice readable format
 */
function formatSummaryForDisplay(summaryObj: any): string {
  let formatted = '';
  
  // Main Topic
  if (summaryObj.mainTopic) {
    formatted += `# ${summaryObj.mainTopic}\n\n`;
  }
  
  // Key Points
  if (summaryObj.keyPoints && summaryObj.keyPoints.length > 0) {
    formatted += `## Key Points Discussed:\n`;
    summaryObj.keyPoints.forEach((point: string, index: number) => {
      formatted += `${index + 1}. ${point}\n`;
    });
    formatted += `\n`;
  }
  
  // Decisions
  if (summaryObj.decisions && summaryObj.decisions.length > 0) {
    formatted += `## Important Decisions Made:\n`;
    summaryObj.decisions.forEach((decision: string, index: number) => {
      formatted += `${index + 1}. ${decision}\n`;
    });
    formatted += `\n`;
  }
  
  // Action Items
  if (summaryObj.actionItems && summaryObj.actionItems.length > 0) {
    formatted += `## Action Items / Next Steps:\n`;
    summaryObj.actionItems.forEach((item: string, index: number) => {
      formatted += `${index + 1}. ${item}\n`;
    });
    formatted += `\n`;
  }
  
  // Summary
  if (summaryObj.summary) {
    formatted += `## Summary:\n${summaryObj.summary}\n`;
  }
  
  return formatted;
}