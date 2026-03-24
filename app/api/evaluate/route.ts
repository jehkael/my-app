import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function normalizeText(text: string) {
  return text
    .trim()
    .replace(/[.,!?]/g, "")
    .replace(/\s+/g, " ");
}

function tokenize(text: string) {
  return normalizeText(text).split(" ").filter(Boolean);
}

function buildSpokenDiff(target: string, transcript: string) {
  const targetWords = tokenize(target);
  const spokenWords = tokenize(transcript);

  const maxLength = Math.max(targetWords.length, spokenWords.length);
  const spokenDiff: { word: string; correct: boolean }[] = [];
  const missingWords: string[] = [];

  for (let i = 0; i < maxLength; i += 1) {
    const targetWord = targetWords[i];
    const spokenWord = spokenWords[i];

    if (spokenWord && targetWord) {
      if (spokenWord === targetWord) {
        spokenDiff.push({ word: spokenWord, correct: true });
      } else {
        spokenDiff.push({ word: spokenWord, correct: false });
      }
    } else if (spokenWord && !targetWord) {
      spokenDiff.push({ word: spokenWord, correct: false });
    } else if (!spokenWord && targetWord) {
      missingWords.push(targetWord);
    }
  }

  return {
    spokenDiff,
    missingWords,
    targetWords,
    spokenWords,
  };
}

function buildScores(target: string, transcript: string) {
  const { spokenDiff, missingWords, targetWords, spokenWords } = buildSpokenDiff(
    target,
    transcript
  );

  const totalTargetWords = Math.max(targetWords.length, 1);
  const correctWords = spokenDiff.filter((token) => token.correct).length;
  const matchedWords = Math.min(correctWords, totalTargetWords);

  const accuracyScore = Math.max(
    0,
    Math.min(100, Math.round((matchedWords / totalTargetWords) * 100))
  );

  const completenessPenalty = Math.round(
    (missingWords.length / totalTargetWords) * 100
  );
  const completenessScore = Math.max(0, 100 - completenessPenalty);

  const spokenLengthRatio =
    spokenWords.length > 0
      ? Math.min(spokenWords.length, targetWords.length) /
        Math.max(spokenWords.length, targetWords.length)
      : 0;

  const fluencyBase = Math.round(
    accuracyScore * 0.5 + completenessScore * 0.35 + spokenLengthRatio * 100 * 0.15
  );
  const fluencyScore = Math.max(0, Math.min(100, fluencyBase));

  const overallScore = Math.round(
    accuracyScore * 0.45 +
      completenessScore * 0.3 +
      fluencyScore * 0.25
  );

  return {
    spokenDiff,
    missingWords,
    accuracyScore,
    completenessScore,
    fluencyScore,
    overallScore,
  };
}

function buildFeedback(params: {
  transcript: string;
  target: string;
  overallScore: number;
  accuracyScore: number;
  completenessScore: number;
  fluencyScore: number;
  missingWords: string[];
}) {
  const {
    transcript,
    target,
    overallScore,
    accuracyScore,
    completenessScore,
    fluencyScore,
    missingWords,
  } = params;

  if (!transcript.trim()) {
    return "음성이 거의 인식되지 않았어요. 조금 더 또렷하게 다시 말해보세요.";
  }

  if (overallScore >= 90) {
    return "아주 좋아요. 발화가 정확하고 문장 완성도도 높아요.";
  }

  if (missingWords.length > 0) {
    return `좋아요. 다만 ${missingWords.join(
      ", "
    )} 같은 단어를 더 또렷하게 넣어 말해보면 점수가 더 올라가요.`;
  }

  if (accuracyScore < 70) {
    return `목표 문장 "${target}" 과 비교했을 때 일부 단어가 다르게 인식됐어요. 문장을 천천히 또박또박 다시 말해보세요.`;
  }

  if (completenessScore < 80) {
    return "문장을 끝까지 다 말하는 데 집중해보세요. 빠진 단어가 있으면 완성도가 낮아져요.";
  }

  if (fluencyScore < 80) {
    return "좋아요. 이제 조금 더 자연스럽고 끊기지 않게 말해보세요.";
  }

  return "좋아요. 조금만 더 정확하게 말하면 더 높은 점수를 받을 수 있어요.";
}

export async function POST(req: Request) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY가 설정되지 않았습니다." },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const audio = formData.get("audio");
    const target = String(formData.get("target") ?? "").trim();

    if (!(audio instanceof File)) {
      return NextResponse.json(
        { error: "audio 파일이 필요합니다." },
        { status: 400 }
      );
    }

    if (!target) {
      return NextResponse.json(
        { error: "target 문장이 필요합니다." },
        { status: 400 }
      );
    }

    const transcription = await client.audio.transcriptions.create({
      file: audio,
      model: "gpt-4o-mini-transcribe",
      language: "ko",
    });

    const text = typeof transcription.text === "string" ? transcription.text : "";
    const transcript = normalizeText(text);

    const {
      spokenDiff,
      missingWords,
      accuracyScore,
      completenessScore,
      fluencyScore,
      overallScore,
    } = buildScores(target, transcript);

    const feedback = buildFeedback({
      transcript,
      target,
      overallScore,
      accuracyScore,
      completenessScore,
      fluencyScore,
      missingWords,
    });

    const suggestion = target;

    return NextResponse.json({
      text: transcript,
      score: overallScore,
      overallScore,
      accuracyScore,
      completenessScore,
      fluencyScore,
      feedback,
      spokenDiff,
      missingWords,
      suggestion,
    });
  } catch (error) {
    console.error("[/api/evaluate] error:", error);

    return NextResponse.json(
      { error: "음성 평가 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}