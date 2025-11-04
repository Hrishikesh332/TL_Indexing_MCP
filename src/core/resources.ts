import { FastMCP } from "fastmcp";
import * as services from "./services/index.js";

let twelveLabsService: services.TwelveLabsService | null = null;

try {
  twelveLabsService = services.TwelveLabsService.initialize();
} catch (error) {
  console.error("TwelveLabs service not initialized for resources:", error);
}

export function registerResources(server: FastMCP) {
  server.addResourceTemplate({
    uriTemplate: "twelvelabs://index/{index_id}",
    name: "TwelveLabs Index Information",
    mimeType: "application/json",
    description: "Get detailed information about a specific TwelveLabs video index",
    arguments: [
      {
        name: "index_id",
        description: "The ID of the index to retrieve",
        required: true,
      },
    ],
    async load({ index_id }) {
      if (!twelveLabsService) {
        return {
          text: JSON.stringify({
            error: "TwelveLabs service is not initialized. Please set TWELVELABS_API_KEY."
          }, null, 2)
        };
      }

      try {
        const index = await twelveLabsService.getIndex(index_id);
        return {
          text: JSON.stringify({
            id: index._id,
            name: index.index_name,
            engines: index.engines,
            created_at: index.created_at,
            status: "available"
          }, null, 2)
        };
      } catch (error: any) {
        return {
          text: JSON.stringify({
            error: error.message || "Failed to retrieve index information",
            index_id
          }, null, 2)
        };
      }
    }
  });

  server.addResourceTemplate({
    uriTemplate: "twelvelabs://task/{task_id}",
    name: "TwelveLabs Task Status",
    mimeType: "application/json",
    description: "Get the current status of a video indexing task",
    arguments: [
      {
        name: "task_id",
        description: "The ID of the task to check",
        required: true,
      },
    ],
    async load({ task_id }) {
      if (!twelveLabsService) {
        return {
          text: JSON.stringify({
            error: "TwelveLabs service is not initialized. Please set TWELVELABS_API_KEY."
          }, null, 2)
        };
      }

      try {
        const task = await twelveLabsService.getTaskStatus(task_id);
        return {
          text: JSON.stringify({
            task_id: task._id,
            index_id: task.index_id,
            status: task.status,
            video_id: task.video_id,
            metadata: task.metadata,
            created_at: task.created_at,
            updated_at: task.updated_at
          }, null, 2)
        };
      } catch (error: any) {
        return {
          text: JSON.stringify({
            error: error.message || "Failed to retrieve task status",
            task_id
          }, null, 2)
        };
      }
    }
  });
}
