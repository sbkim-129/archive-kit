/** 방명록 한 줄. (화면·API·저장소가 같이 쓰는 모양이라 따로 둔다) */
export interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  createdAt: string;
  hidden?: boolean;
}
