import * as fs from 'fs';
import * as path from 'path';

interface TwelveLabsConfig {
  apiKey: string;
  baseUrl?: string;
}

interface CreateIndexParams {
  index_name: string;
  engines: Array<{
    engine_name: string;
    engine_options: string[];
  }>;
}

interface IndexResponse {
  _id: string;
  index_name: string;
  engines: Array<{
    engine_name: string;
    engine_options: string[];
  }>;
  created_at: string;
}

interface VideoIndexingTaskParams {
  index_id: string;
  video_url?: string;
  video_file_path?: string;
  transcription_file?: string;
}

interface TaskResponse {
  _id: string;
  index_id: string;
  status: string;
  video_id?: string;
  created_at: string;
  updated_at: string;
  metadata?: {
    duration?: number;
    filename?: string;
    height?: number;
    width?: number;
  };
  hls?: {
    video_url?: string;
    thumbnail_urls?: string[];
    status?: string;
    updated_at?: string;
  };
  error?: {
    message?: string;
    code?: string;
  };
}

export class TwelveLabsService {
  private apiKey: string;
  private baseUrl: string;

  constructor(config: TwelveLabsConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.twelvelabs.io/v1.3';
  }

  static initialize(): TwelveLabsService {
    const apiKey = process.env.TWELVELABS_API_KEY;
    
    if (!apiKey) {
      throw new Error('TWELVELABS_API_KEY environment variable is not set');
    }

    return new TwelveLabsService({ apiKey });
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'x-api-key': this.apiKey,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `TwelveLabs API error: ${response.status} ${response.statusText} - ${
          errorData.message || JSON.stringify(errorData)
        }`
      );
    }

    return response.json();
  }

  async startVideoIndexingTask(
    params: VideoIndexingTaskParams
  ): Promise<TaskResponse> {
    if (params.video_file_path) {
      return this.uploadLocalVideoFile(params);
    }
    
    const formData: Record<string, any> = {
      index_id: params.index_id,
    };

    if (params.video_url) {
      formData.video_url = params.video_url;
    }

    if (params.transcription_file) {
      formData.transcription_file = params.transcription_file;
    }

    return this.makeRequest<TaskResponse>('/tasks', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
  }

  private async uploadLocalVideoFile(
    params: VideoIndexingTaskParams
  ): Promise<TaskResponse> {
    if (!params.video_file_path) {
      throw new Error('video_file_path is required for local file upload');
    }

    if (!fs.existsSync(params.video_file_path)) {
      throw new Error(`File not found: ${params.video_file_path}`);
    }

    const stats = fs.statSync(params.video_file_path);
    const fileSizeInMB = stats.size / (1024 * 1024);
    
    if (fileSizeInMB > 2048) {
      throw new Error(`File size (${fileSizeInMB.toFixed(2)}MB) exceeds 2GB limit`);
    }

    const fileBuffer = fs.readFileSync(params.video_file_path);
    const fileName = path.basename(params.video_file_path);
    
    const ext = path.extname(fileName).toLowerCase();
    const contentTypeMap: Record<string, string> = {
      '.mp4': 'video/mp4',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.mkv': 'video/x-matroska',
      '.webm': 'video/webm',
      '.flv': 'video/x-flv',
      '.wmv': 'video/x-ms-wmv',
    };
    const contentType = contentTypeMap[ext] || 'video/mp4';

    const formData = new FormData();
    formData.append('index_id', params.index_id);
    
    const blob = new Blob([fileBuffer], { type: contentType });
    formData.append('video_file', blob, fileName);

    if (params.transcription_file) {
      formData.append('transcription_file', params.transcription_file);
    }

    const url = `${this.baseUrl}/tasks`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `TwelveLabs API error: ${response.status} ${response.statusText} - ${
          errorData.message || JSON.stringify(errorData)
        }`
      );
    }

    return response.json();
  }

  async getTaskStatus(taskId: string): Promise<TaskResponse> {
    return this.makeRequest<TaskResponse>(`/tasks/${taskId}`, {
      method: 'GET',
    });
  }

  async getIndex(indexId: string): Promise<IndexResponse> {
    return this.makeRequest<IndexResponse>(`/indexes/${indexId}`, {
      method: 'GET',
    });
  }
}
