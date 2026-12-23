export const REMINDERS_MESSAGE = {
  TITLE: '집안일 몬스터',
  daily: (monsterName: string, choreName: string) =>
    `${monsterName}가 깨어 있어요. 오늘은 '${choreName}' 어때요?`,
  weeklyCard: (doneCount: number) =>
    `이번 주에 집안일을 ${doneCount}번 끝냈어요. 한 주를 돌아볼까요?`,
};
