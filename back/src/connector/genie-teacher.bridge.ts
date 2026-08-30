import { toCourseFileResponse, toCourseResponse } from "./course.presenter.js";
import type { LearningConnector } from "./learning.connector.js";
import { detectLearningMode } from "../genie/learning-mode.js";

export type DiscussionTurn = {
  role: "user" | "assistant";
  content: string;
};

export type GeneratedCourse = {
  course: ReturnType<typeof toCourseResponse>;
  file: ReturnType<typeof toCourseFileResponse>;
};

export interface CourseCreationBridge {
  createCourseFromDiscussion(userId: string, history: DiscussionTurn[]): Promise<GeneratedCourse>;
}

export class GenieTeacherBridge implements CourseCreationBridge {
  constructor(private readonly connector: LearningConnector) {}

  async createCourseFromDiscussion(userId: string, history: DiscussionTurn[]): Promise<GeneratedCourse> {
    const learningMode = [...history]
      .reverse()
      .find(({ role, content }) => role === "user" && detectLearningMode(content));
    const selectedLearningMode = detectLearningMode(learningMode?.content) ?? "quick";
    const learningProgram = history
      .map(({ role, content }) => `${role === "user" ? "U" : "G"}:${content.slice(0, 600)}`)
      .join("\n");
    const course = await this.connector.createCourse({
      user_id: userId,
      learning_request: learningProgram,
      source_type: "learning_program",
      preferred_learning_style: selectedLearningMode,
      resources: [],
    });

    return {
      course: toCourseResponse(course),
      file: toCourseFileResponse(course),
    };
  }
}
