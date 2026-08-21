import type { AppConfig } from "../../config.js";
import type { CourseCreationBridge } from "../../connector/genie-teacher.bridge.js";
import type { LlmClient } from "../../llm/index.js";
import type { DiscussionRepository } from "../genie.repository.js";

export type DiscussionControllerDependencies = {
  config: AppConfig;
  repository: DiscussionRepository;
  llm: LlmClient;
  courseCreator: CourseCreationBridge;
};
