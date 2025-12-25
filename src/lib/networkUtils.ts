// Global Network Utilities for handling connection issues (502, 504, timeouts, etc.)

export interface RetryConfig {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  timeout?: number;
}

const defaultConfig: Required<RetryConfig> = {
  maxRetries: 5,
  baseDelay: 2000,
  maxDelay: 15000,
  timeout: 60000,
};

// Check if error is a network/gateway error
export const isNetworkError = (error: any): boolean => {
  if (!error) return false;
  
  const errorMessage = error.message?.toLowerCase() || '';
  const errorName = error.name?.toLowerCase() || '';
  const statusCode = error.status || error.statusCode || error.code;
  
  // Check for common network error patterns
  const networkPatterns = [
    'fetch',
    'network',
    'timeout',
    'abort',
    'econnrefused',
    'econnreset',
    'enotfound',
    'socket',
    'dns',
    'ssl',
    'certificate',
    'bad gateway',
    'gateway timeout',
    'service unavailable',
  ];
  
  const isNetworkPattern = networkPatterns.some(pattern => 
    errorMessage.includes(pattern) || errorName.includes(pattern)
  );
  
  // Check for HTTP status codes
  const isGatewayError = [502, 503, 504, 520, 521, 522, 523, 524].includes(statusCode);
  
  // Check for specific error types
  const isAbortError = error.name === 'AbortError';
  const isTypeError = error.name === 'TypeError' && errorMessage.includes('fetch');
  
  return isNetworkPattern || isGatewayError || isAbortError || isTypeError;
};

// Calculate delay with exponential backoff and jitter
export const calculateDelay = (attempt: number, config: Required<RetryConfig>): number => {
  const exponentialDelay = config.baseDelay * Math.pow(2, attempt - 1);
  const jitter = Math.random() * 500; // Add some randomness to prevent thundering herd
  return Math.min(exponentialDelay + jitter, config.maxDelay);
};

// Wait for a specified duration
export const delay = (ms: number): Promise<void> => 
  new Promise(resolve => setTimeout(resolve, ms));

// Global fetch with retry logic
export const fetchWithRetry = async (
  url: RequestInfo | URL,
  options?: RequestInit,
  config: RetryConfig = {}
): Promise<Response> => {
  const finalConfig = { ...defaultConfig, ...config };
  let lastError: any;
  
  for (let attempt = 1; attempt <= finalConfig.maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), finalConfig.timeout);
    
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      // Retry on gateway errors (502, 503, 504)
      if ([502, 503, 504].includes(response.status) && attempt < finalConfig.maxRetries) {
        const retryDelay = calculateDelay(attempt, finalConfig);
        console.warn(`Gateway error ${response.status}, retrying in ${retryDelay}ms (attempt ${attempt}/${finalConfig.maxRetries})`);
        await delay(retryDelay);
        continue;
      }
      
      return response;
    } catch (error: any) {
      clearTimeout(timeoutId);
      lastError = error;
      
      if (attempt < finalConfig.maxRetries && isNetworkError(error)) {
        const retryDelay = calculateDelay(attempt, finalConfig);
        console.warn(`Network error, retrying in ${retryDelay}ms (attempt ${attempt}/${finalConfig.maxRetries}):`, error.message);
        await delay(retryDelay);
      } else if (attempt === finalConfig.maxRetries) {
        break;
      } else {
        throw error;
      }
    }
  }
  
  throw lastError || new Error('Max retries exceeded');
};

// Generic operation wrapper with retry logic
export const withRetry = async <T>(
  operation: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> => {
  const finalConfig = { ...defaultConfig, ...config };
  let lastError: any;
  
  for (let attempt = 1; attempt <= finalConfig.maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      
      if (attempt < finalConfig.maxRetries && isNetworkError(error)) {
        const retryDelay = calculateDelay(attempt, finalConfig);
        console.warn(`Operation failed, retrying in ${retryDelay}ms (attempt ${attempt}/${finalConfig.maxRetries}):`, error.message);
        await delay(retryDelay);
      } else if (attempt === finalConfig.maxRetries) {
        break;
      } else {
        throw error;
      }
    }
  }
  
  throw lastError || new Error('Max retries exceeded');
};

// Safe operation wrapper that returns default value on failure
export const safeOperation = async <T>(
  operation: () => Promise<T>,
  defaultValue: T,
  config: RetryConfig = {}
): Promise<T> => {
  try {
    return await withRetry(operation, config);
  } catch (error) {
    console.error('Operation failed after all retries:', error);
    return defaultValue;
  }
};

// Create a custom fetch function for Supabase client
export const createSupabaseFetch = (config: RetryConfig = {}): typeof fetch => {
  return (url: RequestInfo | URL, options?: RequestInit) => 
    fetchWithRetry(url, options, config);
};
