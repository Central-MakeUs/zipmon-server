export const REMINDERS_MESSAGE = {
  TITLE: '집안일 몬스터',
  daily: (monsterName: string, choreName: string, estimatedMinutes: number) =>
    `${monsterName}가 깨어 있어요. '${choreName}', ${estimatedMinutes}분이면 끝나요.`,
  weeklyCard: (doneCount: number) =>
    `이번 주에 집안일을 ${doneCount}번 끝냈어요. 한 주를 돌아볼까요?`,
};
