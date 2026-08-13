import { toCourseFileResponse, toCourseResponse } from "./course.presenter.js";
import type { LearningConnector } from "./learning.connector.js";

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
    const learningProgram = history
      .map(({ role, content }) => `${role === "user" ? "U" : "G"}:${content.slice(0, 600)}`)
      .join("\n");
    const course = await this.connector.createCourse({
      user_id: userId,
      learning_request: learningProgram,
      source_type: "learning_program",
      lesson_count: 1,
      resources: [],
    });

    return {
      course: toCourseResponse(course),
      file: toCourseFileResponse(course),
    };
  }
}
