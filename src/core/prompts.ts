import { FastMCP } from "fastmcp";

export function registerPrompts(server: FastMCP) {
  server.addPrompt({
    name: "index_video_workflow",
    description: "Complete workflow for indexing a video to an existing TwelveLabs index",
    arguments: [
      {
        name: "video_path",
        description: "Path to the video file to index",
        required: true,
      },
      {
        name: "index_id",
        description: "ID of the existing index to use",
        required: true,
      },
    ],
    load: async ({ video_path, index_id }) => {
      return `To index the video at ${video_path} to index ${index_id}:

1. Use the existing index ID: ${index_id}
2. Start video indexing with the video file path: ${video_path}
3. Monitor the task status until it reaches "ready" state
4. Once ready, the video will be searchable and analyzable

Use these tools in sequence:
- start_video_indexing (with index_id: ${index_id})
- get_indexing_task_status (poll every 5-10 seconds until ready)

Note: Index must already exist. Use your index management MCP to create indexes.`;
    }
  });

  server.addPrompt({
    name: "monitor_task",
    description: "Instructions for monitoring a video indexing task",
    arguments: [
      {
        name: "task_id",
        description: "Task ID to monitor",
        required: true,
      },
    ],
    load: async ({ task_id }) => {
      return `Monitoring task ${task_id}:

Poll the task status every 5-10 seconds using get_indexing_task_status.

Status meanings:
- "pending": Task is queued, waiting to start
- "indexing": Video is being processed
- "ready": Indexing complete! Video is now searchable
- "failed": Indexing failed (check error details)

The video_id will be available once status is "ready".`;
    }
  });
}
