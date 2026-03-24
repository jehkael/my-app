import type { DifficultyKey, Mission, ThemeKey } from "./types";

export const THEME_LABELS: Record<ThemeKey, string> = {
  drama: "Drama",
  kpop: "K-pop",
  daily: "Daily",
};

export const DIFFICULTY_LABELS: Record<DifficultyKey, string> = {
  beginner: "초급",
  intermediate: "중급",
  advanced: "고급",
};

export const CHALLENGE_SIZE = 3;

export const MISSION_SETS: Record<ThemeKey, Record<DifficultyKey, Mission[]>> = {
  drama: {
    beginner: [
      {
        id: "drama-b1",
        situation: "First Meeting",
        sentence: "만나서 반가워요.",
        meaning: "Nice to meet you.",
        vibe: "Drama first encounter",
      },
      {
        id: "drama-b2",
        situation: "Worried Friend",
        sentence: "괜찮아요?",
        meaning: "Are you okay?",
        vibe: "Caring scene",
      },
      {
        id: "drama-b3",
        situation: "Goodbye Scene",
        sentence: "내일 또 만나요.",
        meaning: "See you again tomorrow.",
        vibe: "Warm ending scene",
      },
    ],
    intermediate: [
      {
        id: "drama-i1",
        situation: "Confession",
        sentence: "나 너 좋아해.",
        meaning: "I like you.",
        vibe: "Youth drama confession",
      },
      {
        id: "drama-i2",
        situation: "Late Night Call",
        sentence: "지금 뭐 하고 있어?",
        meaning: "What are you doing right now?",
        vibe: "Phone call scene",
      },
      {
        id: "drama-i3",
        situation: "Comforting a Friend",
        sentence: "괜찮아, 내가 옆에 있을게.",
        meaning: "It's okay, I'll stay by your side.",
        vibe: "Emotional comfort scene",
      },
    ],
    advanced: [
      {
        id: "drama-a1",
        situation: "Emotional Reunion",
        sentence: "다시 만나서 정말 믿기지 않아.",
        meaning: "I can't believe we're meeting again.",
        vibe: "Melodrama reunion",
      },
      {
        id: "drama-a2",
        situation: "Promise Scene",
        sentence: "무슨 일이 있어도 네 편이 되어줄게.",
        meaning: "No matter what happens, I'll be on your side.",
        vibe: "Promise scene",
      },
      {
        id: "drama-a3",
        situation: "Heartfelt Confession",
        sentence: "오랫동안 말하고 싶었는데 이제야 용기가 났어.",
        meaning:
          "I've wanted to say this for a long time, and only now found the courage.",
        vibe: "Deep confession",
      },
    ],
  },

  kpop: {
    beginner: [
      {
        id: "kpop-b1",
        situation: "Concert Greeting",
        sentence: "안녕하세요!",
        meaning: "Hello!",
        vibe: "Stage opening",
      },
      {
        id: "kpop-b2",
        situation: "Fan Event",
        sentence: "정말 좋아해요.",
        meaning: "I really like you.",
        vibe: "Fan sign moment",
      },
      {
        id: "kpop-b3",
        situation: "Encore",
        sentence: "한 번 더 해주세요.",
        meaning: "Please do it one more time.",
        vibe: "Concert crowd line",
      },
    ],
    intermediate: [
      {
        id: "kpop-i1",
        situation: "After Concert",
        sentence: "오늘 무대 정말 최고였어요.",
        meaning: "Today's performance was amazing.",
        vibe: "Concert ending comment",
      },
      {
        id: "kpop-i2",
        situation: "Backstage Talk",
        sentence: "오늘 진짜 긴장 많이 했어.",
        meaning: "I was really nervous today.",
        vibe: "Backstage idol moment",
      },
      {
        id: "kpop-i3",
        situation: "Fan Message",
        sentence: "항상 응원해 줘서 고마워요.",
        meaning: "Thank you for always supporting me.",
        vibe: "Fan communication",
      },
    ],
    advanced: [
      {
        id: "kpop-a1",
        situation: "Award Speech",
        sentence: "항상 응원해 주셔서 진심으로 감사합니다.",
        meaning: "Thank you sincerely for always supporting me.",
        vibe: "Award acceptance",
      },
      {
        id: "kpop-a2",
        situation: "Ending Ment",
        sentence: "오늘 이 무대는 여러분 덕분에 더 빛날 수 있었어요.",
        meaning: "This stage shined even brighter because of you.",
        vibe: "Concert ending ment",
      },
      {
        id: "kpop-a3",
        situation: "Documentary Interview",
        sentence:
          "힘든 순간도 있었지만 멤버들과 함께라서 버틸 수 있었어요.",
        meaning:
          "There were hard moments, but I endured because I was with the members.",
        vibe: "Interview clip",
      },
    ],
  },

  daily: {
    beginner: [
      {
        id: "daily-b1",
        situation: "Cafe Order",
        sentence: "아이스 아메리카노 주세요.",
        meaning: "An iced Americano, please.",
        vibe: "Cafe scene",
      },
      {
        id: "daily-b2",
        situation: "Asking Time",
        sentence: "지금 몇 시예요?",
        meaning: "What time is it now?",
        vibe: "Basic daily line",
      },
      {
        id: "daily-b3",
        situation: "Simple Preference",
        sentence: "저는 커피를 좋아해요.",
        meaning: "I like coffee.",
        vibe: "Everyday conversation",
      },
    ],
    intermediate: [
      {
        id: "daily-i1",
        situation: "Weekend Plan",
        sentence: "주말에 친구를 만나서 같이 밥을 먹을 거예요.",
        meaning:
          "I'm going to meet my friend and eat together this weekend.",
        vibe: "Weekend conversation",
      },
      {
        id: "daily-i2",
        situation: "Morning Routine",
        sentence: "저는 아침마다 커피를 마시고 책을 읽어요.",
        meaning: "Every morning I drink coffee and read a book.",
        vibe: "Routine sharing",
      },
      {
        id: "daily-i3",
        situation: "Food Opinion",
        sentence: "한국 음식은 정말 맛있어서 자주 먹고 싶어요.",
        meaning:
          "Korean food is so delicious that I want to eat it often.",
        vibe: "Food talk",
      },
    ],
    advanced: [
      {
        id: "daily-a1",
        situation: "Language Learning",
        sentence:
          "새로운 언어를 배울 때는 틀리는 것을 두려워하지 않는 게 중요해요.",
        meaning:
          "When learning a new language, it's important not to be afraid of making mistakes.",
        vibe: "Reflective daily topic",
      },
      {
        id: "daily-a2",
        situation: "Travel Habit",
        sentence:
          "저는 여행을 가기 전에 그 나라의 문화와 음식을 미리 찾아보는 편이에요.",
        meaning:
          "Before traveling, I tend to look up that country's culture and food in advance.",
        vibe: "Lifestyle sharing",
      },
      {
        id: "daily-a3",
        situation: "Weekend Style",
        sentence:
          "주말에는 집에서 쉬기도 하지만 가끔은 전시회를 보러 가기도 해요.",
        meaning:
          "On weekends I rest at home, but sometimes I also go to exhibitions.",
        vibe: "Personal habit",
      },
    ],
  },
};

export function getChallengeMissions(theme: ThemeKey, difficulty: DifficultyKey) {
  return MISSION_SETS[theme][difficulty].slice(0, CHALLENGE_SIZE);
}