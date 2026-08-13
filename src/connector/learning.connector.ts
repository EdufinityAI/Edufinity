import { CourseFileRenderer } from "../teacher/course-file.renderer.js";
import type { Course, CourseRepository } from "../teacher/course.repository.js";
import { TeacherService } from "../teacher/teacher.service.js";
import { TerractiveService } from "../terractive/terractive.service.js";
import { TerractiveTemplateRenderer } from "../terractive/template.renderer.js";
import type { CourseDocument, CreateCourseRequest } from "./course.schema.js";

export class LearningConnector {
  constructor(
    private readonly teacher: TeacherService,
    private readonly terractive: TerractiveService,
    private readonly activityRenderer: TerractiveTemplateRenderer,
    private readonly courseRenderer: CourseFileRenderer,
    private readonly courses: CourseRepository,
  ) {}

  async createCourse(input: CreateCourseRequest): Promise<Course> {
    const plan = await this.teacher.createCoursePlan({
      learningRequest: input.learning_request,
      sourceType: input.source_type,
      audienceLevel: input.audience_level,
      lessonCount: input.lesson_count,
      resources: input.resources,
    });
    const activities = await this.terractive.createActivities(plan.lessons);
    const htmlContent = await this.renderDocument(plan, activities);
    const document: CourseDocument = { schemaVersion: 1, plan, activities };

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

  async renderCourseFile(course: Course): Promise<string> {
    return this.renderDocument(course.document.plan, course.document.activities);
  }

  private async renderDocument(
    plan: CourseDocument["plan"],
    activities: CourseDocument["activities"],
  ): Promise<string> {
    const renderedActivities = await Promise.all(activities.map(async (activity) => ({
      lessonId: activity.lesson_id,
      document: await this.activityRenderer.render(activity),
    })));
    return this.courseRenderer.render(plan, renderedActivities);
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
