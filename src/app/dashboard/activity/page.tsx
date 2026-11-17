"use client";

import ActivityFeed from "@/components/activity/ActivityFeed";
import { StaffScreen } from "@/components/dashboard/staff/ScreenIntro";
import { staffApi } from "@/lib/api";

/** ACTIVITY: every change in ILP, scoped by the staff role (admins see all, CSMs their book). */
export default function ActivityPage() {
  return (
    <StaffScreen intro="activity">
      <ActivityFeed audience="staff" client={staffApi} memberHref={(id) => `/dashboard/members/${encodeURIComponent(id)}`} />
    </StaffScreen>
  );
}
