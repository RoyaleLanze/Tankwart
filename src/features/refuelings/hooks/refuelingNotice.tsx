import { useFocusEffect } from "expo-router";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

import { translate, type TextKey } from "@/lib/i18n";

import {
  createNoticeMailbox,
  type NoticeMailbox,
  type RefuelingNotice,
} from "../logic/noticeMailbox";

const NOTICE_KEYS: Record<RefuelingNotice, TextKey> = {
  saved: "refuelings.savedNotice",
  deleted: "refuelings.deletedNotice",
};

const MailboxContext = createContext<NoticeMailbox | null>(null);

/**
 * Holds the mailbox between the screens. A ref-like value, not state: posting must not
 * re-render anything. Mount it with a `key` per user, so a notice never outlives a sign-out.
 */
export function RefuelingNoticeProvider({ children }: { children: ReactNode }) {
  const [mailbox] = useState(createNoticeMailbox);
  return <MailboxContext.Provider value={mailbox}>{children}</MailboxContext.Provider>;
}

function useMailbox(): NoticeMailbox {
  const mailbox = useContext(MailboxContext);
  if (!mailbox) throw new Error("useMailbox must be used inside RefuelingNoticeProvider");
  return mailbox;
}

/** Returns `post`, for the flows that close their screen after saving or deleting. */
export function usePostRefuelingNotice() {
  return useMailbox().post;
}

/**
 * For the screens a refueling flow ends on: the message to show, if a flow just posted one, and
 * `dismiss`. The mailbox is read when the screen gets the focus, so the screen the flow starts
 * on never takes its own notice. The message goes away with the focus: it is for this arrival.
 */
export function useRefuelingNotice() {
  const mailbox = useMailbox();
  const [notice, setNotice] = useState<RefuelingNotice | null>(null);

  useFocusEffect(
    useCallback(() => {
      setNotice(mailbox.take());
      return () => setNotice(null);
    }, [mailbox]),
  );

  return {
    message: notice ? translate(NOTICE_KEYS[notice]) : undefined,
    dismiss: () => setNotice(null),
  };
}
