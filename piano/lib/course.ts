import sourceRaw from '../data/lessons.json';
import pathRaw from '../data/path.json';
import videosRaw from '../data/videos.json';
import stagesRaw from '../data/stages.json';
import drillsRaw from '../data/drills.json';
import rhythmsRaw from '../data/rhythms.json';
import quizRaw from '../data/quiz.json';
import type { Drill, PathLesson, QuizQuestion, RhythmPattern, SourceLesson, Stage, VideoPick } from '../types';

export const lessons = pathRaw as unknown as PathLesson[];
export const stages = stagesRaw as unknown as Stage[];
export const drills = drillsRaw as unknown as Drill[];
export const rhythms = rhythmsRaw as unknown as RhythmPattern[];
export const questions = quizRaw as unknown as QuizQuestion[];
/** 63 video gốc; lộ trình soạn từ đây nhưng không bắt xem hết */
export const sources = sourceRaw.lessons as unknown as SourceLesson[];
export const videos = videosRaw as unknown as VideoPick[];

export const findLesson = (id: string | undefined) => lessons.find((lesson) => lesson.id === id);
export const findStage = (id: string | undefined) => stages.find((stage) => stage.id === id);
export const findDrill = (id: string | undefined) => drills.find((drill) => drill.id === id);
export const findRhythm = (id: string | undefined) => rhythms.find((rhythm) => rhythm.id === id);
export const findSource = (code: string) => sources.find((source) => source.lessonCode === code)!;
export const lessonsOf = (stageId: string) => lessons.filter((lesson) => lesson.stage === stageId);
export const questionsOf = (stageId: string) => questions.filter((question) => question.stage === stageId);
export const stageNumber = (id: string) => stages.findIndex((stage) => stage.id === id) + 1;
/** Bài 1, Bài 2… tính theo vị trí trong lộ trình */
export const lessonNumber = (lesson: PathLesson) => lessons.indexOf(lesson) + 1;
export const lessonPath = (lesson: PathLesson, step?: number) => `bai/${lessonNumber(lesson)}${step ? `/${step}` : ''}`;
