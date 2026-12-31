export type IeltsSkill = 'listening' | 'reading' | 'writing' | 'speaking';

/** Phần tóm tắt để học của một kỹ năng, nội dung ở src/data/ielts.json. */
export interface IeltsGuide {
  id: IeltsSkill;
  label: string;
  format: string[];
  method: string[];
}

export interface IeltsNote {
  id: string;
  skill: IeltsSkill;
  title: string;
  content: string;
  /** own: tự đúc kết. collected: gom nhặt từ nơi khác. */
  kind: 'own' | 'collected';
  source: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type IeltsNoteDraft = Pick<IeltsNote, 'title' | 'content' | 'kind' | 'source'>;
