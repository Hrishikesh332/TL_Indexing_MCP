import { FastMCP } from "fastmcp";
import { z } from "zod";
import * as services from "./services/index.js";

let twelveLabsService: services.TwelveLabsService | null = null;

try {
  twelveLabsService = services.TwelveLabsService.initialize();
} catch (error) {
  console.error("TwelveLabs service not initialized:", error);
}

export function registerTools(server: FastMCP) {
  server.addTool({
    name: "start_video_indexing",
    description: "Start a video indexing task with TwelveLabs. Upload and index a LOCAL video file for search and analysis. Provide the absolute path to a video file on your system.",
    parameters: z.object({
      index_id: z.string().describe("The ID of the index to add the video to"),
      video_file_path: z.string().describe("Absolute path to the local video file to upload and index (e.g., '/path/to/video.mp4')"),
      transcription_file: z.string().optional().describe("Path to transcription file (optional)")
    }),
    execute: async (params) => {
      if (!twelveLabsService) {
        throw new Error("TwelveLabs service is not initialized. Please set TWELVELABS_API_KEY environment variable.");
      }

      if (!params.video_file_path) {
        throw new Error("video_file_path is required for video indexing");
      }

      const result = await twelveLabsService.startVideoIndexingTask({
        index_id: params.index_id,
        video_file_path: params.video_file_path,
        transcription_file: params.transcription_file
      });

      return JSON.stringify({
        success: true,
        task_id: result._id,
        index_id: result.index_id,
        status: result.status,
        message: `Video file uploaded and indexing task started successfully. Task ID: ${result._id}`,
        details: result
      }, null, 2);
    }
  });

  server.addTool({
    name: "get_indexing_task_status",
    description: "Get the current status of a video indexing task. Returns status (pending, processing, ready, or failed), video ID when ready, and metadata. Use this to monitor task progress and check when indexing is complete.",
    parameters: z.object({
      task_id: z.string().describe("The ID of the indexing task obtained from start_video_indexing")
    }),
    execute: async (params) => {
      if (!twelveLabsService) {
        throw new Error("TwelveLabs service is not initialized. Please set TWELVELABS_API_KEY environment variable.");
      }

      const result = await twelveLabsService.getTaskStatus(params.task_id);

      const statusInfo: Record<string, string> = {
        pending: "Task is queued and waiting to start",
        processing: "Video is currently being processed and indexed",
        ready: "Indexing complete! Video is now searchable and analyzable",
        failed: "Indexing failed - check error details"
      };

      return JSON.stringify({
        success: true,
        task_id: result._id,
        status: result.status,
        status_description: statusInfo[result.status] || `Status: ${result.status}`,
        video_id: result.video_id,
        metadata: result.metadata,
        hls: result.hls,
        error: result.error,
        created_at: result.created_at,
        updated_at: result.updated_at,
        details: result
      }, null, 2);
    }
  });
}
