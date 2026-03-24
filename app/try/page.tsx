"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CHALLENGE_SIZE,
  DIFFICULTY_LABELS,
  getChallengeMissions,
  THEME_LABELS,
} from "@/lib/speaking/missions";
import { loadHistory, saveHistory } from "@/lib/speaking/storage";
import type {
  ChallengeResult,
  DifficultyKey,
  EvaluationState,
  ThemeKey,
} from "@/lib/speaking/types";
import type { TryStatus } from "@/lib/speaking/status";

const emptyEvaluationState: EvaluationState = {
  transcript: "",
  score: null,
  overallScore: null,
  accuracyScore: null,
  completenessScore: null,
  fluencyScore: null,
  feedback: "",
  error: "",
  spokenDiff: [],
  missingWords: [],
  suggestion: "",
  hasResult: false,
};

function getLevel(totalAttempts: number, averageScore: number) {
  if (totalAttempts >= 40 && averageScore >= 85) return 5;
  if (totalAttempts >= 25 && averageScore >= 78) return 4;
  if (totalAttempts >= 15 && averageScore >= 70) return 3;
  if (totalAttempts >= 5) return 2;
  return 1;
}

function getLevelTitle(level: number) {
  switch (level) {
    case 1:
      return "Rookie Speaker";
    case 2:
      return "Scene Repeater";
    case 3:
      return "Korean Challenger";
    case 4:
      return "Confident Speaker";
    case 5:
      return "Fluent Performer";
    default:
      return "Rookie Speaker";
  }
}

function getAttemptsRequiredForLevel(level: number) {
  switch (level) {
    case 1:
      return 5;
    case 2:
      return 15;
    case 3:
      return 25;
    case 4:
      return 40;
    default:
      return 40;
  }
}

export default function TryPage() {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const [theme, setTheme] = useState<ThemeKey>("drama");
  const [difficulty, setDifficulty] = useState<DifficultyKey>("intermediate");
  const [currentIndex, setCurrentIndex] = useState(0);

  const [status, setStatus] = useState<TryStatus>("idle");
  const [evaluation, setEvaluation] =
    useState<EvaluationState>(emptyEvaluationState);

  const [challengeResults, setChallengeResults] = useState<ChallengeResult[]>(
    []
  );

  const missions = useMemo(
    () => getChallengeMissions(theme, difficulty),
    [theme, difficulty]
  );

  const currentMission = missions[currentIndex];
  const targetSentence = currentMission.sentence;

  const isBusy = status === "recording" || status === "evaluating";
  const isRecording = status === "recording";
  const isChallengeComplete = status === "challengeComplete";

  const averageScore =
    challengeResults.length > 0
      ? Math.round(
          challengeResults.reduce((sum, item) => sum + (item.score ?? 0), 0) /
            challengeResults.length
        )
      : 0;

  const totalAttempts = challengeResults.length;

  const bestScore =
    challengeResults.length > 0
      ? Math.max(...challengeResults.map((item) => item.score ?? 0))
      : 0;

  const recentScores = challengeResults
    .slice(-5)
    .map((item) => item.score ?? 0);

  const lastScore =
    challengeResults.length > 0
      ? challengeResults[challengeResults.length - 1]?.score ?? 0
      : 0;

  const prevScore =
    challengeResults.length > 1
      ? challengeResults[challengeResults.length - 2]?.score ?? 0
      : 0;

  const scoreDelta = lastScore - prevScore;

  const userLevel = getLevel(totalAttempts, averageScore);
  const userLevelTitle = getLevelTitle(userLevel);

  const nextLevelTarget =
    userLevel < 5 ? getAttemptsRequiredForLevel(userLevel + 1) : null;

  const attemptsToNextLevel =
    nextLevelTarget !== null ? Math.max(0, nextLevelTarget - totalAttempts) : 0;

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakExample = (text: string) => {
    try {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setEvaluation((prev) => ({
          ...prev,
          error: "이 브라우저에서는 음성 재생을 지원하지 않습니다.",
        }));
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ko-KR";
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;

      const voices = window.speechSynthesis.getVoices();
      const koreanVoice =
        voices.find((voice) => voice.lang === "ko-KR") ||
        voices.find((voice) => voice.lang.startsWith("ko"));

      if (koreanVoice) {
        utterance.voice = koreanVoice;
      }

      utterance.onerror = () => {
        setEvaluation((prev) => ({
          ...prev,
          error: "예시 음성을 재생하지 못했습니다.",
        }));
      };

      setEvaluation((prev) => ({ ...prev, error: "" }));
      window.speechSynthesis.speak(utterance);
    } catch {
      setEvaluation((prev) => ({
        ...prev,
        error: "예시 음성을 재생하지 못했습니다.",
      }));
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      stopSpeaking();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    const history = loadHistory();
    setChallengeResults(history);
  }, []);

  const resetEvaluation = () => {
    setEvaluation(emptyEvaluationState);
  };

  const resetWholeChallenge = () => {
    stopSpeaking();
    setCurrentIndex(0);
    resetEvaluation();
    setStatus("idle");
  };

  const changeTheme = (nextTheme: ThemeKey) => {
    if (isBusy) return;
    stopSpeaking();
    setTheme(nextTheme);
    setCurrentIndex(0);
    resetEvaluation();
    setStatus("idle");
  };

  const changeDifficulty = (nextDifficulty: DifficultyKey) => {
    if (isBusy) return;
    stopSpeaking();
    setDifficulty(nextDifficulty);
    setCurrentIndex(0);
    resetEvaluation();
    setStatus("idle");
  };

  const startRecording = async () => {
    try {
      stopSpeaking();
      resetEvaluation();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        try {
          setStatus("evaluating");

          const audioBlob = new Blob(chunksRef.current, {
            type: "audio/webm",
          });

          const formData = new FormData();
          formData.append("audio", audioBlob, "recording.webm");
          formData.append("target", targetSentence);

          const res = await fetch("/api/evaluate", {
            method: "POST",
            body: formData,
          });

          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.error || "upload failed");
          }

          const nextTranscript = data.text ?? "";
          const nextScore =
            typeof data.score === "number" ? data.score : null;

          setEvaluation({
            transcript: nextTranscript,
            score: data.overallScore ?? nextScore,
            overallScore:
              typeof data.overallScore === "number"
                ? data.overallScore
                : nextScore,
            accuracyScore:
              typeof data.accuracyScore === "number"
                ? data.accuracyScore
                : null,
            completenessScore:
              typeof data.completenessScore === "number"
                ? data.completenessScore
                : null,
            fluencyScore:
              typeof data.fluencyScore === "number" ? data.fluencyScore : null,
            feedback: data.feedback ?? "",
            error: "",
            spokenDiff: Array.isArray(data.spokenDiff) ? data.spokenDiff : [],
            missingWords: Array.isArray(data.missingWords)
              ? data.missingWords
              : [],
            suggestion: data.suggestion ?? "",
            hasResult: true,
          });

          setChallengeResults((prev) => {
            const nextItem: ChallengeResult = {
              missionId: `${currentMission.id}-${Date.now()}`,
              theme,
              difficulty,
              situation: currentMission.situation,
              sentence: currentMission.sentence,
              transcript: nextTranscript,
              score: nextScore,
            };

            const updated = [...prev, nextItem];
            saveHistory(updated);
            return updated;
          });

          setStatus("result");
        } catch (err) {
          setEvaluation((prev) => ({
            ...prev,
            error:
              err instanceof Error
                ? err.message
                : "음성 변환 중 오류가 발생했습니다.",
          }));
          setStatus("idle");
        } finally {
          streamRef.current?.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      };

      mediaRecorder.start();
      setStatus("recording");
    } catch {
      setEvaluation((prev) => ({
        ...prev,
        error: "마이크 권한을 확인해주세요.",
      }));
      setStatus("idle");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setStatus("evaluating");
  };

  const goToNextChallengeMission = () => {
    if (isBusy) return;

    if (currentIndex >= CHALLENGE_SIZE - 1) {
      setStatus("challengeComplete");
      return;
    }

    stopSpeaking();
    setCurrentIndex((prev) => prev + 1);
    resetEvaluation();
    setStatus("idle");
  };

  const finishChallenge = () => {
    setStatus("challengeComplete");
  };

  const scoreColor =
    evaluation.score === null
      ? "text-black"
      : evaluation.score >= 90
      ? "text-green-600"
      : evaluation.score >= 70
      ? "text-blue-600"
      : evaluation.score >= 50
      ? "text-orange-500"
      : "text-red-600";

  if (isChallengeComplete) {
    return (
      <main className="min-h-screen bg-white text-black px-6 py-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <h1 className="text-3xl font-bold">Situation Challenge Complete</h1>

          <div className="rounded-3xl border border-black p-6 bg-pink-50">
            <p className="text-sm text-gray-600 mb-2">Mission Summary</p>
            <p className="text-5xl font-bold text-pink-700">
              평균 {averageScore}점
            </p>
            <p className="text-lg text-gray-700 mt-3">
              {THEME_LABELS[theme]} · {DIFFICULTY_LABELS[difficulty]} 미션 3개를
              완료했어요.
            </p>
          </div>

          <div className="rounded-3xl border border-black p-6 bg-yellow-50 space-y-3">
            <p className="text-sm text-gray-500">현재 레벨</p>
            <p className="text-4xl font-bold">Lv.{userLevel}</p>
            <p className="text-xl text-gray-700">{userLevelTitle}</p>

            <p className="text-sm text-gray-600 pt-2">
              {scoreDelta > 0
                ? `🔥 지난 기록보다 ${scoreDelta}점 상승했어요`
                : scoreDelta < 0
                ? `📍 지난 기록보다 ${Math.abs(
                    scoreDelta
                  )}점 낮아요. 한 번 더 도전해보세요`
                : "➖ 지난 기록과 같은 점수예요"}
            </p>

            <p className="text-sm text-gray-600">
              {userLevel < 5
                ? `다음 레벨까지 ${attemptsToNextLevel}번 남았어요`
                : "최고 레벨에 도달했어요"}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-3xl border border-black p-6 bg-white">
              <p className="text-sm text-gray-500">총 시도 횟수</p>
              <p className="text-3xl font-bold mt-2">{totalAttempts}</p>
            </div>

            <div className="rounded-3xl border border-black p-6 bg-white">
              <p className="text-sm text-gray-500">평균 점수</p>
              <p className="text-3xl font-bold mt-2">{averageScore}</p>
            </div>

            <div className="rounded-3xl border border-black p-6 bg-white">
              <p className="text-sm text-gray-500">최고 점수</p>
              <p className="text-3xl font-bold mt-2">{bestScore}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-black p-6 space-y-4 bg-white">
            <p className="text-sm text-gray-500">최근 5회 점수 추이</p>

            {recentScores.length > 0 ? (
              <div className="flex items-end gap-3 h-44">
                {recentScores.map((score, index) => (
                  <div
                    key={`${score}-${index}`}
                    className="flex-1 flex flex-col items-center gap-2"
                  >
                    <div className="text-sm font-semibold">{score}</div>
                    <div
                      className="w-full rounded-t-2xl bg-pink-500"
                      style={{ height: `${Math.max(score, 8)}%` }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">아직 기록이 없어요.</p>
            )}
          </div>

          <div className="rounded-3xl border border-black p-6 space-y-4">
            <p className="text-sm text-gray-500">최근 기록</p>

            {challengeResults
              .slice(-6)
              .reverse()
              .map((item, index) => (
                <div
                  key={`${item.missionId}-${index}`}
                  className="rounded-2xl border border-gray-200 p-4 space-y-2"
                >
                  <p className="text-sm text-gray-500">
                    {THEME_LABELS[item.theme]} ·{" "}
                    {DIFFICULTY_LABELS[item.difficulty]}
                  </p>
                  <p className="text-lg font-bold">{item.situation}</p>
                  <p className="text-xl font-semibold">{item.sentence}</p>
                  <p className="text-base text-gray-600">
                    인식 결과: {item.transcript || "인식된 문장이 없어요."}
                  </p>
                  <p className="text-lg font-bold">
                    점수: {item.score !== null ? `${item.score}점` : "없음"}
                  </p>
                </div>
              ))}
          </div>

          <div className="flex gap-3 flex-wrap">
            <button
              onClick={resetWholeChallenge}
              className="rounded-2xl bg-blue-600 text-white px-8 py-5 text-2xl font-bold shadow-lg hover:scale-105 transition"
            >
              🔁 다시 챌린지 하기
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-black px-6 py-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-3xl font-bold">Korean Situation Challenge</h1>
          <div className="text-sm text-gray-500">
            {THEME_LABELS[theme]} · {DIFFICULTY_LABELS[difficulty]} · Mission{" "}
            {currentIndex + 1} / {CHALLENGE_SIZE}
          </div>
        </div>

        <div className="flex gap-3 flex-wrap">
          {(["drama", "kpop", "daily"] as ThemeKey[]).map((value) => (
            <button
              key={value}
              onClick={() => changeTheme(value)}
              disabled={isBusy}
              className={[
                "rounded-2xl px-5 py-3 text-lg font-semibold transition disabled:opacity-50",
                theme === value
                  ? "bg-pink-600 text-white"
                  : "border border-black text-black bg-white",
              ].join(" ")}
            >
              {THEME_LABELS[value]}
            </button>
          ))}
        </div>

        <div className="flex gap-3 flex-wrap">
          {(["beginner", "intermediate", "advanced"] as DifficultyKey[]).map(
            (value) => (
              <button
                key={value}
                onClick={() => changeDifficulty(value)}
                disabled={isBusy}
                className={[
                  "rounded-2xl px-5 py-3 text-lg font-semibold transition disabled:opacity-50",
                  difficulty === value
                    ? "bg-black text-white"
                    : "border border-black text-black bg-white",
                ].join(" ")}
              >
                {DIFFICULTY_LABELS[value]}
              </button>
            )
          )}
        </div>

        <div className="rounded-3xl border border-black p-6 bg-gradient-to-br from-pink-50 to-white space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-gray-500">
              Mission {currentIndex + 1} / {CHALLENGE_SIZE}
            </p>
            {currentMission.vibe && (
              <span className="rounded-full bg-pink-100 px-3 py-1 text-sm font-medium text-pink-700">
                {currentMission.vibe}
              </span>
            )}
          </div>

          <div>
            <p className="text-sm text-gray-500 mb-1">Situation</p>
            <p className="text-2xl font-bold">{currentMission.situation}</p>
          </div>

          <div>
            <p className="text-sm text-gray-500 mb-1">Say this in Korean</p>
            <p className="text-3xl font-semibold leading-relaxed">
              {currentMission.sentence}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500 mb-1">Meaning</p>
            <p className="text-lg text-gray-700">{currentMission.meaning}</p>
          </div>

          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => speakExample(currentMission.sentence)}
              disabled={isBusy}
              className="rounded-2xl bg-gray-900 text-white px-5 py-3 text-lg font-semibold disabled:opacity-50"
            >
              ▶ 예시 듣기
            </button>

            {evaluation.hasResult && (
              <button
                onClick={() => speakExample(currentMission.sentence)}
                disabled={isBusy}
                className="rounded-2xl border border-black px-5 py-3 text-lg font-semibold disabled:opacity-50"
              >
                ↺ 다시 듣기
              </button>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-black p-6 bg-gray-50">
          <p className="text-sm text-gray-500 mb-2">진행 상황</p>
          <div className="flex gap-2">
            {Array.from({ length: CHALLENGE_SIZE }).map((_, index) => {
              const active = index === currentIndex;

              return (
                <div
                  key={index}
                  className={[
                    "h-3 flex-1 rounded-full",
                    index < currentIndex
                      ? "bg-green-500"
                      : active
                      ? "bg-pink-500"
                      : "bg-gray-200",
                  ].join(" ")}
                />
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-black p-6 bg-white">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <p className="text-sm text-gray-500">총 시도</p>
              <p className="text-2xl font-bold">{totalAttempts}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">현재 레벨</p>
              <p className="text-2xl font-bold">Lv.{userLevel}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">최고 점수</p>
              <p className="text-2xl font-bold">{bestScore}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 flex-wrap items-center">
          {status === "idle" && !evaluation.hasResult && (
            <button
              onClick={startRecording}
              className="rounded-2xl bg-black text-white px-6 py-4 text-xl font-semibold"
            >
              🎤 따라 말하기
            </button>
          )}

          {isRecording && (
            <button
              onClick={stopRecording}
              className="rounded-2xl bg-red-600 text-white px-6 py-4 text-xl font-semibold"
            >
              녹음 종료
            </button>
          )}

          {status === "result" && currentIndex < CHALLENGE_SIZE - 1 && (
            <button
              onClick={goToNextChallengeMission}
              className="rounded-2xl bg-emerald-600 text-white px-8 py-5 text-2xl font-bold"
            >
              다음 미션으로 →
            </button>
          )}

          {status === "result" && currentIndex === CHALLENGE_SIZE - 1 && (
            <button
              onClick={finishChallenge}
              className="rounded-2xl bg-purple-600 text-white px-8 py-5 text-2xl font-bold"
            >
              결과 보기 →
            </button>
          )}

          {status === "result" && (
            <button
              onClick={startRecording}
              className="rounded-2xl border border-black px-5 py-4 text-lg font-semibold"
            >
              Try again to beat your score
            </button>
          )}
        </div>

        {status === "recording" && (
          <p className="text-base text-red-600 font-medium">녹음 중입니다...</p>
        )}

        {status === "evaluating" && (
          <p className="text-base text-blue-600 font-medium">
            음성을 분석 중입니다...
          </p>
        )}

        {evaluation.transcript && (
          <div className="rounded-3xl border border-black p-6 space-y-3">
            <p className="text-sm text-gray-500">You said:</p>
            <p className="text-2xl font-medium leading-relaxed">
              {evaluation.transcript}
            </p>
          </div>
        )}

        {evaluation.hasResult && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-3xl border border-black p-5 bg-white">
              <p className="text-sm text-gray-500">정확도</p>
              <p className="text-3xl font-bold mt-2">
                {evaluation.accuracyScore ?? "-"}
              </p>
            </div>

            <div className="rounded-3xl border border-black p-5 bg-white">
              <p className="text-sm text-gray-500">완성도</p>
              <p className="text-3xl font-bold mt-2">
                {evaluation.completenessScore ?? "-"}
              </p>
            </div>

            <div className="rounded-3xl border border-black p-5 bg-white">
              <p className="text-sm text-gray-500">자연스러움</p>
              <p className="text-3xl font-bold mt-2">
                {evaluation.fluencyScore ?? "-"}
              </p>
            </div>
          </div>
        )}

        {evaluation.spokenDiff.length > 0 && (
          <div className="rounded-3xl border border-black p-6 space-y-3">
            <p className="text-sm text-gray-500">틀린 부분 하이라이트</p>
            <div className="text-2xl leading-relaxed font-medium">
              {evaluation.spokenDiff.map((token, index) => (
                <span
                  key={`${token.word}-${index}`}
                  className={
                    token.correct ? "text-black" : "text-red-600 font-bold"
                  }
                >
                  {token.word}
                  {index < evaluation.spokenDiff.length - 1 ? " " : ""}
                </span>
              ))}
            </div>
            <p className="text-sm text-gray-500">
              빨간색은 목표 문장과 다른 단어예요.
            </p>
          </div>
        )}

        {evaluation.missingWords.length > 0 && (
          <div className="rounded-3xl border border-black p-6 space-y-3">
            <p className="text-sm text-gray-500">빠진 단어</p>
            <div className="flex flex-wrap gap-2">
              {evaluation.missingWords.map((word, index) => (
                <span
                  key={`${word}-${index}`}
                  className="rounded-full border border-red-300 bg-red-50 px-4 py-2 text-lg text-red-700 font-medium"
                >
                  {word}
                </span>
              ))}
            </div>
            <p className="text-sm text-gray-500">
              이 단어들을 넣어서 다시 말해보세요.
            </p>
          </div>
        )}

        {evaluation.suggestion && (
          <div className="rounded-3xl border border-black p-6 space-y-3">
            <p className="text-sm text-gray-500">추천 정답 문장</p>
            <p className="text-2xl font-semibold leading-relaxed text-green-600">
              {evaluation.suggestion}
            </p>
            <p className="text-sm text-gray-500">
              이 문장을 그대로 다시 따라 말해보세요.
            </p>
          </div>
        )}

        {evaluation.score !== null && (
          <div className="rounded-3xl border border-black p-6">
            <p className="text-sm text-gray-500 mb-2">이번 미션 점수</p>
            <p className={`text-5xl font-bold ${scoreColor}`}>
              {evaluation.score}점
            </p>
          </div>
        )}

        {evaluation.feedback && (
          <div className="rounded-3xl border border-black p-6">
            <p className="text-sm text-gray-500 mb-2">피드백</p>
            <p className="text-xl leading-relaxed">{evaluation.feedback}</p>
          </div>
        )}

        {evaluation.error && (
          <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-red-700 text-lg">
            {evaluation.error}
          </div>
        )}
      </div>
    </main>
  );
}