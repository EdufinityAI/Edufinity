import { CourseFileRenderer } from "../teacher/course-file.renderer.js";
import type { Course, CourseRepository } from "../teacher/course.repository.js";
import { TeacherService } from "../teacher/teacher.service.js";
import { fixedLessonCountForLearningStyle } from "../teacher/preferred-learning-style.js";
import { TerractiveService } from "../terractive/terractive.service.js";
import { TerractiveTemplateRenderer } from "../terractive/template.renderer.js";
import { createCspNonce, requireValidCspNonce } from "../security/csp-nonce.js";
import type { CourseDocument, CreateCourseRequest } from "./course.schema.js";
import type { FollowUpSuggestion } from "./follow-up-suggestion.js";

export class LearningConnector {
  constructor(
    private readonly teacher: TeacherService,
    private readonly terractive: TerractiveService,
    private readonly activityRenderer: TerractiveTemplateRenderer,
    private readonly courseRenderer: CourseFileRenderer,
    private readonly courses: CourseRepository,
  ) {}

  async createCourse(input: CreateCourseRequest): Promise<Course> {
    const lessonCount = input.preferred_learning_style
      ? fixedLessonCountForLearningStyle(input.preferred_learning_style)
      : input.lesson_count ?? 1;
    const plan = await this.teacher.createCoursePlan({
      learningRequest: input.learning_request,
      sourceType: input.source_type,
      audienceLevel: input.audience_level,
      preferredLearningStyle: input.preferred_learning_style,
      lessonCount,
      resources: input.resources,
    });
    const activities = await this.terractive.createActivities(plan.lessons);
    const htmlContent = await this.renderDocument(this.planForGeneratedLessons(plan, activities), activities);
    const document: CourseDocument = { schemaVersion: 1, plan, activities, completedLessonIds: [] };

    return this.courses.createCourse({
      userId: input.user_id,
      sourceType: input.source_type,
      learningRequest: input.learning_request,
      title: plan.title,
      document,
      htmlContent,
      fileName: `${slugify(plan.title)}.html`,
    });
  }

  async renderCourseFile(course: Course, scriptNonce?: string): Promise<string> {
    return this.renderDocument(
      this.planForGeneratedLessons(course.document.plan, course.document.activities),
      course.document.activities,
      scriptNonce,
    );
  }

  async renderActivityDocument(
    activity: CourseDocument["activities"][number],
    scriptNonce?: string,
  ): Promise<string> {
    return this.activityRenderer.render(
      activity,
      requireValidCspNonce(scriptNonce ?? createCspNonce()),
    );
  }

  async generateNextLesson(course: Course): Promise<Course | null> {
    if (course.sourceType !== "learning_path") return null;

    const { plan, activities } = course.document;
    const nextLesson = plan.lessons[activities.length];
    if (!nextLesson) return null;

    const [nextActivity] = await this.terractive.createActivities([nextLesson]);
    const document: CourseDocument = { ...course.document, activities: [...activities, nextActivity] };
    const htmlContent = await this.renderDocument(this.planForGeneratedLessons(plan, document.activities), document.activities);
    return this.courses.updateCourseDocument(course.id, course.userId, document, htmlContent);
  }

  async createFollowUpCourse(course: Course, recommendation: FollowUpSuggestion): Promise<Course> {
    return this.createCourse({
      user_id: course.userId,
      learning_request: recommendation.learning_request,
      source_type: "learning_request",
      audience_level: recommendation.level,
      preferred_learning_style: course.document.plan.preferred_learning_style,
      resources: [],
    });
  }

  private async renderDocument(
    plan: CourseDocument["plan"],
    activities: CourseDocument["activities"],
    scriptNonce = createCspNonce(),
  ): Promise<string> {
    const nonce = requireValidCspNonce(scriptNonce);
    const renderedActivities = await Promise.all(activities.map(async (activity) => ({
      lessonId: activity.lesson_id,
      document: await this.activityRenderer.render(activity, nonce),
    })));
    return this.courseRenderer.render(plan, renderedActivities, nonce);
  }

  private planForGeneratedLessons(
    plan: CourseDocument["plan"],
    activities: CourseDocument["activities"],
  ): CourseDocument["plan"] {
    return { ...plan, lessons: plan.lessons.slice(0, activities.length) };
  }
}

function slugify(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return slug || "edufinity-course";
}
