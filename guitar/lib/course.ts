import resourcesRaw from '../data/resources.json';
import pathRaw from '../data/path.json';
import stagesRaw from '../data/stages.json';
import patternsRaw from '../data/patterns.json';
import schemasRaw from '../data/schemas.json';
import quizRaw from '../data/quiz.json';
import type { PathLesson, Pattern, QuizQuestion, Schema, SourceModule, Stage, Topic } from '../types';

export const lessons = pathRaw as unknown as PathLesson[];
export const stages = stagesRaw as unknown as Stage[];
export const modules = resourcesRaw.modules as unknown as SourceModule[];
export const patterns = patternsRaw as unknown as Pattern[];
export const schemas = schemasRaw as unknown as Schema[];
export const topics = quizRaw.topics as Topic[];
export const questions = quizRaw.questions as unknown as QuizQuestion[];

export const findLesson = (id: string | undefined) => lessons.find((lesson) => lesson.id === id);
export const findSchema = (id: string) => schemas.find((schema) => schema.id === id)!;
export const findPattern = (id: string | undefined) => patterns.find((pattern) => pattern.id === id);
export const findQuestion = (id: string) => questions.find((question) => question.id === id)!;
export const findVideo = (videoId: string | undefined) => modules.flatMap(({ videos }) => videos).find((video) => video.videoId === videoId);
export const moduleOf = (stageId: string) => modules.find(({ id }) => id === stageId)!;
export const lessonsOf = (stageId: string) => lessons.filter((lesson) => lesson.stage === stageId);
export const questionsOf = (topicId: string) => questions.filter((question) => question.topic === topicId);
export const stageNumber = (id: string) => stages.findIndex((stage) => stage.id === id) + 1;
export const allTasks = stages.flatMap((stage) => stage.tasks);
/** Bài 1, Bài 2… tính theo vị trí trong lộ trình */
export const lessonNumber = (lesson: PathLesson) => lessons.indexOf(lesson) + 1;
export const lessonPath = (lesson: PathLesson, step?: number) => `bai/${lessonNumber(lesson)}${step ? `/${step}` : ''}`;
