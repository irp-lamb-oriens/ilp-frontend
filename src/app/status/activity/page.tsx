"use client";

import ActivityFeed from "@/components/activity/ActivityFeed";
import MemberIntro from "@/components/status/MemberIntro";
import { clientApi } from "@/lib/status";

/** ACTIVITY: what happened on the member's file: their own changes and what their lawyer and the ILP team did. */
export default function MemberActivityPage() {
  return (
    <>
      <MemberIntro
        screen="activity"
        title="Activity on your account"
        what="What happened on your ILP file, newest first: changes you made, and what your lawyer and the ILP team did, with the date and time."
        how={[
          "Search or filter by what changed and the dates.",
          "If something here looks wrong, write to your team in Messages.",
        ]}
        why="Your legal file is yours. You can see who changed it and when."
      />
      <ActivityFeed audience="member" client={clientApi} />
    </>
  );
}
