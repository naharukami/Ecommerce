import prisma from "./prisma";

export type TutorBadgeStats = {
  averageRating: number;
  reviewCount: number;
  isTopTutor: boolean;
};

// Threshold config: Average rating of 3.5+ and at least 1 review
export const TOP_TUTOR_RATING_THRESHOLD = 3.5;
export const TOP_TUTOR_REVIEW_COUNT_THRESHOLD = 1;

/**
 * Calculates a tutor's rating metrics and checks for Top Tutor status
 */
export async function getTutorRatingStats(tutorId: number): Promise<TutorBadgeStats> {
  const sessions = await prisma.tutoring_sessions.findMany({
    where: {
      tutor_id: tutorId,
      review: { isNot: null },
    },
    include: {
      review: true,
    },
  });

  const count = sessions.length;
  if (count === 0) {
    return {
      averageRating: 0,
      reviewCount: 0,
      isTopTutor: false,
    };
  }

  const sum = sessions.reduce((acc, s) => acc + (s.review?.rating ?? 0), 0);
  const averageRating = sum / count;
  const isTopTutor = averageRating >= TOP_TUTOR_RATING_THRESHOLD && count >= TOP_TUTOR_REVIEW_COUNT_THRESHOLD;

  return {
    averageRating,
    reviewCount: count,
    isTopTutor,
  };
}

/**
 * Calculates rating stats for a batch of tutors, avoiding N+1 queries.
 */
export async function getBatchTutorsStats(tutorIds: number[]): Promise<Record<number, TutorBadgeStats>> {
  if (tutorIds.length === 0) return {};

  const sessions = await prisma.tutoring_sessions.findMany({
    where: {
      tutor_id: { in: tutorIds },
      review: { isNot: null },
    },
    include: {
      review: true,
    },
  });

  const statsMap: Record<number, TutorBadgeStats> = {};

  tutorIds.forEach((id) => {
    const tutorSessions = sessions.filter((s) => s.tutor_id === id);
    const count = tutorSessions.length;

    if (count === 0) {
      statsMap[id] = {
        averageRating: 0,
        reviewCount: 0,
        isTopTutor: false,
      };
    } else {
      const sum = tutorSessions.reduce((acc, s) => acc + (s.review?.rating ?? 0), 0);
      const averageRating = sum / count;
      const isTopTutor = averageRating >= TOP_TUTOR_RATING_THRESHOLD && count >= TOP_TUTOR_REVIEW_COUNT_THRESHOLD;

      statsMap[id] = {
        averageRating,
        reviewCount: count,
        isTopTutor,
      };
    }
  });

  return statsMap;
}
