"use client";

import ActivityFeed from "@/components/activity/ActivityFeed";
import LawyerIntro from "@/components/lawyer/LawyerIntro";
import { providerApi } from "@/lib/provider";

/** ACTIVITY: the lawyer's own changes and what happened on their clients' files and calls. */
export default function LawyerActivityPage() {
  return (
    <>
      <LawyerIntro screen="activity" />
      <ActivityFeed audience="lawyer" client={providerApi} />
    </>
  );
}
