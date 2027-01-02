import lessonsRaw from '../data/lessons.json';
import notesRaw from '../data/lesson-notes.json';
import stagesRaw from '../data/stages.json';
import drillsRaw from '../data/drills.json';
import rhythmsRaw from '../data/rhythms.json';
import quizRaw from '../data/quiz.json';
import skillsRaw from '../data/skills.json';
import type { Drill, Lesson, LessonNote, LessonType, QuizQuestion, RhythmPattern, Stage } from '../types';

export const lessons = lessonsRaw.lessons as unknown as Lesson[];
export const course = lessonsRaw.course;
export const stages = stagesRaw as unknown as Stage[];
export const drills = drillsRaw as unknown as Drill[];
export const rhythms = rhythmsRaw as unknown as RhythmPattern[];
export const questions = quizRaw as unknown as QuizQuestion[];
const skills: Record<string, string> = skillsRaw;
export const skillLabel = (slug: string) => skills[slug] ?? slug;

const notes = notesRaw as unknown as Record<string, LessonNote>;

export const noteOfLesson = (lesson: Lesson) => notes[lesson.lessonCode];
export const findLesson = (code: string | undefined) => lessons.find((lesson) => lesson.lessonCode === code);
export const findStage = (id: string | undefined) => stages.find((stage) => stage.id === id);
export const findDrill = (id: string | undefined) => drills.find((drill) => drill.id === id);
export const findRhythm = (id: string | undefined) => rhythms.find((rhythm) => rhythm.id === id);
export const lessonsOf = (stageId: string) => lessons.filter((lesson) => lesson.moduleId === stageId);
export const questionsOf = (stageId: string) => questions.filter((question) => question.stage === stageId);
export const stageNumber = (id: string) => stages.findIndex((stage) => stage.id === id) + 1;

export const TYPE_LABEL: Record<LessonType, string> = {
  theory: 'Lý thuyết',
  technique: 'Kỹ thuật',
  rhythm: 'Tiết tấu',
  exercise: 'Bài tập',
  song: 'Tác phẩm',
  scale_chord: 'Thang âm, hợp âm',
  etude: 'Etude',
};

/** Tên bài ngắn, kèm số bài của khóa học: "Bài 8-1" */
export function lessonNumber(lesson: Lesson) {
  const [part, number] = lesson.lessonCode.split('-');
  return `${part === 'II' ? 'Phần II, bài' : 'Bài'} ${number.replace('.', '-')}`;
}
