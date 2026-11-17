"use client";

import ActivityFeed from "@/components/activity/ActivityFeed";
import { CsmScreen } from "@/components/csm/CsmScreen";
import { csmApi } from "@/lib/api";

/** ACTIVITY: what happened on the CSM's members' files, and the CSM's own changes. */
export default function Page() {
  return (
    <CsmScreen intro="activity">
      <ActivityFeed audience="csm" client={csmApi} memberHref={(id) => `/csm/book/${encodeURIComponent(id)}`} />
    </CsmScreen>
  );
}
