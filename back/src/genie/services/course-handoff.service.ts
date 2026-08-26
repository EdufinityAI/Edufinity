import type {
  CourseCreationBridge,
  DiscussionTurn,
} from "../../connector/genie-teacher.bridge.js";
import type { DiscussionRepository } from "../genie.repository.js";
import { toAiResponse } from "./learning-response.service.js";

export const COURSE_READY_MESSAGE = "Your interactive course is ready.";

type CourseHandoffInput = {
  discussionId: string;
  userId: string;
  history: DiscussionTurn[];
};

type CourseHandoffDependencies = {
  courseCreator: CourseCreationBridge;
  repository: Pick<DiscussionRepository, "addMessage">;
};

export async function createCourseHandoff(
  input: CourseHandoffInput,
  { courseCreator, repository }: CourseHandoffDependencies,
) {
  const generatedCourse = await courseCreator.createCourseFromDiscussion(
    input.userId,
    input.history,
  );
  const assistantMessage = await repository.addMessage(input.discussionId, {
    role: "assistant",
    content: COURSE_READY_MESSAGE,
  });

  return {
    ai_response: toAiResponse(assistantMessage),
    ...generatedCourse,
  };
}
