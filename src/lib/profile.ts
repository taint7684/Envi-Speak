import { getLocalDb, GUEST_PROFILE_ID, createUuid, getDeviceId } from "@/lib/db";
import { getSupabaseClient } from "@/lib/supabase";

export interface LearnerProfile {
  dailyMinutes: 10 | 15 | 30 | 60 | 90 | 120 | 180;
  interests: string[];
  role: "IT" | "BA";
  knownWords: number;
  completedAt: string;
}

export async function getActiveProfileId(): Promise<string> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return GUEST_PROFILE_ID;
  }

  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw new Error(`Supabase session check failed: ${error.message}`);
  return data.session?.user.id ?? GUEST_PROFILE_ID;
}

export async function getLearnerProfile(
  profileId: string,
): Promise<LearnerProfile | null> {
  const stored = await getLocalDb().preferences.get([
    profileId,
    "learnerProfile",
  ]);
  if (stored?.value && typeof stored.value === "object") {
    return parseLearnerProfile(stored.value);
  }

  const events = await getLocalDb().events
    .where("profileId")
    .equals(profileId)
    .toArray();
  const onboardingEvents = events
    .filter((event) => event.type === "onboarding_completed")
    .sort((left, right) => {
      const byTime = Date.parse(left.ts) - Date.parse(right.ts);
      if (byTime !== 0) return byTime;
      const byDevice = left.device_id.localeCompare(right.device_id);
      return byDevice || left.id.localeCompare(right.id);
    });
  const latest = onboardingEvents[onboardingEvents.length - 1];
  if (!latest) return null;

  const payload = latest.payload;
  const profile = parseLearnerProfile({
    dailyMinutes: payload.daily_minutes,
    interests: payload.interests,
    role: payload.role,
    knownWords: payload.known_words,
    completedAt: latest.ts,
  });
  await getLocalDb().preferences.put({
    profileId,
    key: "learnerProfile",
    value: profile,
  });
  return profile;
}

function parseLearnerProfile(value: unknown): LearnerProfile {
  if (!value || typeof value !== "object") {
    throw new Error("Stored learner profile is invalid.");
  }
  const profile = value as Partial<LearnerProfile>;
  if (
    ![10, 15, 30, 60, 90, 120, 180].includes(profile.dailyMinutes ?? -1) ||
    !Array.isArray(profile.interests) ||
    profile.interests.length !== 3 ||
    !profile.interests.every((interest) => typeof interest === "string") ||
    (profile.role !== "IT" && profile.role !== "BA") ||
    typeof profile.knownWords !== "number" ||
    !Number.isInteger(profile.knownWords) ||
    profile.knownWords < 0 ||
    profile.knownWords > 3000 ||
    typeof profile.completedAt !== "string"
  ) {
    throw new Error("Stored learner profile is invalid.");
  }

  return profile as LearnerProfile;
}

export async function saveLearnerProfile(
  profile: Omit<LearnerProfile, "completedAt">,
): Promise<LearnerProfile> {
  if (![10, 15, 30, 60, 90, 120, 180].includes(profile.dailyMinutes)) {
    throw new RangeError("Choose a supported daily duration.");
  }
  if (profile.interests.length !== 3) {
    throw new RangeError("Choose exactly three interests.");
  }
  if (
    !profile.interests.every(
      (interest) => typeof interest === "string" && interest.trim().length > 0,
    )
  ) {
    throw new Error("Each interest must be a non-empty topic.");
  }
  if (profile.role !== "IT" && profile.role !== "BA") {
    throw new Error("Choose IT or BA as a role.");
  }
  if (
    !Number.isInteger(profile.knownWords) ||
    profile.knownWords < 0 ||
    profile.knownWords > 3000
  ) {
    throw new RangeError("Known word estimate must be from 0 to 3000.");
  }

  const profileId = await getActiveProfileId();
  const deviceId = await getDeviceId();
  const db = getLocalDb();
  const completedAt = new Date().toISOString();
  const savedProfile: LearnerProfile = { ...profile, completedAt };
  const eventId = createUuid();
  const event = {
    id: eventId,
    profileId,
    device_id: deviceId,
    ts: completedAt,
    type: "onboarding_completed",
    payload: {
      v: 1,
      daily_minutes: profile.dailyMinutes,
      interests: profile.interests,
      role: profile.role,
      known_words: profile.knownWords,
    },
  };

  await db.transaction(
    "rw",
    db.preferences,
    db.events,
    db.outbox,
    async () => {
      await db.preferences.put({
        profileId,
        key: "learnerProfile",
        value: savedProfile,
      });
      await db.events.add(event);
      await db.outbox.add({
        profileId,
        eventId,
        createdAt: completedAt,
      });
    },
  );

  return savedProfile;
}
