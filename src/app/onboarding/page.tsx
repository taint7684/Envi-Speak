"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { curriculumTopics } from "@/lib/curriculum";
import { saveLearnerProfile } from "@/lib/profile";

const durations = [10, 15, 30, 60, 90, 120, 180] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const [dailyMinutes, setDailyMinutes] = useState<(typeof durations)[number]>(30);
  const [interests, setInterests] = useState<string[]>([]);
  const [role, setRole] = useState<"IT" | "BA" | null>(null);
  const [knownWords, setKnownWords] = useState("0");
  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleInterest = (interest: string) => {
    setInterests((current) =>
      current.includes(interest)
        ? current.filter((value) => value !== interest)
        : current.length < 3
          ? [...current, interest]
          : current,
    );
  };

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage("");

    try {
      await saveLearnerProfile({
        dailyMinutes,
        interests,
        role: role ?? "IT",
        knownWords: Number(knownWords),
      });
      router.push("/");
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "The profile could not be saved.";
      console.error("Could not save the learner profile.", caught);
      setErrorMessage(message);
      setSaving(false);
    }
  };

  const canStart =
    interests.length === 3 &&
    role !== null &&
    Number.isInteger(Number(knownWords)) &&
    Number(knownWords) >= 0 &&
    Number(knownWords) <= 3000;

  return (
    <div className="page-stack onboarding-page">
      <h1>Bắt đầu</h1>
      <form className="onboarding-form" onSubmit={submitProfile}>
        <fieldset className="onboarding-group">
          <legend>Thời lượng cấu hình</legend>
          <div className="choice-grid duration-grid">
            {durations.map((duration) => (
              <button
                className={`choice-button${dailyMinutes === duration ? " is-selected" : ""}`}
                key={duration}
                type="button"
                aria-pressed={dailyMinutes === duration}
                onClick={() => setDailyMinutes(duration)}
              >
                {duration} phút
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="onboarding-group">
          <legend>3 sở thích</legend>
          <div className="choice-grid interest-grid">
            {curriculumTopics.map((topic) => {
              const selected = interests.includes(topic.title);
              return (
                <button
                  className={`choice-button${selected ? " is-selected" : ""}`}
                  key={topic.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={!selected && interests.length === 3}
                  onClick={() => toggleInterest(topic.title)}
                >
                  {topic.title}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="onboarding-group">
          <legend>Vai trò</legend>
          <div className="choice-grid role-grid">
            {(["IT", "BA"] as const).map((option) => (
              <button
                className={`choice-button${role === option ? " is-selected" : ""}`}
                key={option}
                type="button"
                aria-pressed={role === option}
                onClick={() => setRole(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="onboarding-group">
          <legend>K</legend>
          <input
            className="onboarding-number"
            type="number"
            min="0"
            max="3000"
            step="1"
            value={knownWords}
            onChange={(event) => setKnownWords(event.target.value)}
            aria-label="K"
          />
        </fieldset>

        {errorMessage && (
          <p className="onboarding-error" role="alert">
            {errorMessage}
          </p>
        )}
        <button
          className="button button-primary onboarding-submit"
          type="submit"
          disabled={!canStart || saving}
        >
          Bắt đầu
        </button>
      </form>
    </div>
  );
}
