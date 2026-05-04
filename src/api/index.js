// @ts-check
import Config from 'react-native-config';
import axios from 'axios';
import { 
  formatArticleListResponse, 
  formatArticleDetailResponse, 
  formatTextResponse,
  parseChatHistoryMessages 
} from '../utils/responseFormatter';

const FASTAPI_BACKEND_ENDPOINT = Config.FASTAPI_BACKEND_ENDPOINT

const apiClient = axios.create({
  baseURL: FASTAPI_BACKEND_ENDPOINT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
});

// Add request interceptor to include Firebase auth token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      // Get Firebase user token
      const auth = require('@react-native-firebase/auth').default;
      const currentUser = auth().currentUser;
      
      if (currentUser) {
        const token = await currentUser.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
      } else {
        console.warn('[API Request] No authenticated user found');
      }
    } catch (error) {
      console.error('[API Request] Error getting Firebase token:', error);
    }
 
    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// Add response interceptor to log successful connections
apiClient.interceptors.response.use(
  (response) => {
    console.log(`[API Success] ${response.config.method?.toUpperCase()} ${response.config.url} - Status: ${response.status}`);
    return response;
  },
  (error) => {
    if (error.response) {
      console.error(`[API Error] ${error.config?.method?.toUpperCase()} ${error.config?.url} - Status: ${error.response.status}`);
      console.error(`[API Error Data]`, error.response.data);
    } else if (error.request) {
      console.error(`[API Error] No response received from ${error.config?.url}`);
    } else {
      console.error(`[API Error]`, error.message);
    }
    return Promise.reject(error);
  }
);

/**
 * Mengambil riwayat chat user untuk fitur "Lanjutkan"
 * @param {number | string} userId
 */
export const getChatHistory = async (userId) => {
  try {
    const response = await apiClient.get(`/api/v1/chat/history/${userId}`);
    console.log(`[getChatHistory] Successfully fetched history for user ${userId}`);
    
    // Check if response has the expected structure
    if (response.data?.status === 'success' && response.data?.data) {
      const historyData = response.data.data;
      
      // If there are messages, parse them
      if (historyData.messages && Object.keys(historyData.messages).length > 0) {
        const messages = historyData.messages;
        
        // Convert messages object to array and sort by timestamp
        const messagesArray = Object.entries(messages).map(([key, message]) => ({
          ...message,
          id: key
        })).sort((a, b) => a.timestamp - b.timestamp);
        
        const parsedHistory = await parseChatHistoryMessages(messagesArray);
        
        
        // Return just the last message for welcome screen, but keep full data for chat continuation
        return {
          lastMessage: historyData.lastMessage || 'Chat Sebelumnya',
          messages: parsedHistory,
          created_at: historyData.created_at
        };
      }
    }
    
    // Return null if no valid history found
    return null;
  } catch (error) {
    console.error('[getChatHistory] Error fetching chat history:', error);
    return null;
  }
};

/**
 * @typedef {{
 * role: 'bot',
 * content: string,
 * sources: any[],
 * citations: any[]
 * }} BotMessage
 */

/**
 * @param {string} prompt
 * @param {number | string | null | undefined} userId
 * @param {boolean} isNewSession
 * @returns {Promise<BotMessage>}
 */
export const generateMessage = async (prompt, userId, isNewSession = false) => {
  try {
    const finalUserId = userId ? String(userId) : "guest_user";

    const payload = {
      message: prompt,
      user_id: finalUserId,
      is_new_session: isNewSession,
    };

    console.log('[generateMessage] Sending Payload to MP-Backend:', JSON.stringify(payload, null, 2));

    const response = await apiClient.post('/api/v1/chat', payload);

    console.log('[generateMessage] Response from MP-Backend:', JSON.stringify(response.data, null, 2));

    console.log('[generateMessage] ✅ MP-Backend connection successful');

    // Handle structured tool response for news articles
    if (response?.data?.tool_response?.results && Array.isArray(response.data.tool_response.results)) {
      return await formatArticleListResponse(
        response.data.tool_response.results,
        response.data.citations || [],
        response.data.response || response.data.content || null
      );
    }

    // Handle 'articles' type response
    if (response?.data?.type === 'articles' && response?.data?.content?.results && Array.isArray(response.data.content.results)) {
      return await formatArticleListResponse(
        response.data.content.results,
        response.data.citations || [],
        response.data.response || response.data.content?.text || null
      );
    }

    // Handle single detailed article response
    if (response?.data?.type === 'article_detail' && response?.data?.content) {
      return await formatArticleDetailResponse(
        response.data.content,
        response.data.citations || [],
        response.data.response || null
      );
    }

    // Handle text responses
    if (response?.data?.type === 'text') {
      return await formatTextResponse(
        response.data.content || 'No content provided',
        response.data.citations || []
      );
    }

    // Handle plain response field
    if (response?.data?.response) {
      return await formatTextResponse(
        response.data.response,
        response.data.citations || []
      );
    }

    // Handle raw string response
    if (typeof response.data === 'string') {
      return await formatTextResponse(response.data, []);
    }

    console.error('Unknown response format:', response.data);
    throw new Error('Unexpected response format');

  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('API Error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        config: { url: error.config?.url, method: error.config?.method, data: error.config?.data },
      });
      
      throw error;
    } else {
      console.error('An unexpected error occurred:', error);
      throw error;
    }
  }
};

/**
 * Fetch detailed article by ID from FastAPI Backend
 * @param {number | string} articleId
 * @returns {Promise<any>}
 */
export const getArticleDetails = async (articleId) => {
  try {
    const response = await apiClient.get(`/api/v1/news/articles/${articleId}`);
    return response.data;
  } catch (error) {
    console.error('[getArticleDetails] Error fetching article details:', error);
    return null;
  }
};