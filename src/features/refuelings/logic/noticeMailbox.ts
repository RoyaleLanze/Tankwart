/** What happened to a refueling on a screen the user has just left (saved or deleted). */
export type RefuelingNotice = "saved" | "deleted";

/**
 * One slot between two screens: the form or the delete dialog posts what happened, the screen
 * the user lands on takes it. Taking empties the slot, so each notice is shown once; a newer one
 * replaces an older one that nobody took.
 */
export type NoticeMailbox = {
  post: (notice: RefuelingNotice) => void;
  take: () => RefuelingNotice | null;
};

export function createNoticeMailbox(): NoticeMailbox {
  let pending: RefuelingNotice | null = null;
  return {
    post: (notice) => {
      pending = notice;
    },
    take: () => {
      const notice = pending;
      pending = null;
      return notice;
    },
  };
}
