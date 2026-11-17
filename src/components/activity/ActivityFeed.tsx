"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ApiClient } from "@/lib/api";
import { apiListSource } from "@/lib/listSource";
import { useStreamedList } from "@/lib/useStreamedList";
import { DataTable, DateInput, EmptyState, ListFooter, SearchInput, Select, StatusPill, type Column } from "@/components/ui";
import {
  ACTIVITY_PATH, type ActivityAudience, type ActivityItem, ago, CATEGORIES_FOR, CATEGORY_LABELS, detailText, fieldsText, formatWhen,
  howText, PORTAL_LABELS, ROLE_LABELS, whereText,
} from "./activityModel";
import s from "./ActivityFeed.module.scss";

export interface ActivityFeedProps {
  audience: ActivityAudience;
  client: ApiClient;
  /** Link to a member's page in this portal (staff and CSM). */
  memberHref?: (clientId: string) => string;
  /** Only this member (a member page's own Activity section). */
  clientId?: string;
  /** Rows per page. */
  pageSize?: number;
}

const ROLE_OPTIONS: Record<ActivityAudience, string[]> = {
  staff: ["admin", "staff", "csm", "lawyer", "member", "system", "anonymous"],
  csm: ["staff", "csm", "lawyer", "member", "system"],
  lawyer: ["lawyer", "member", "staff", "csm", "system"],
  member: [],
};

/**
 * The Activity page of every portal: who did what, where, when and how,
 * newest first. Each portal gets only the rows its person may see (the
 * server scopes them); staff also see the screen, the request and, for
 * admins, the IP address.
 */
export default function ActivityFeed({ audience, client, memberHref, clientId, pageSize = 30 }: ActivityFeedProps) {
  const staffView = audience === "staff" || audience === "csm";
  const [category, setCategory] = useState("");
  const [portal, setPortal] = useState("");
  const [role, setRole] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const source = useMemo(() => apiListSource<ActivityItem>(client, ACTIVITY_PATH[audience], clientId ? { clientId } : {}), [client, audience, clientId]);
  const filters = useMemo(() => ({ category, portal, role, from, to }), [category, portal, role, from, to]);
  const list = useStreamedList<ActivityItem>(source, { key: `activity-${audience}-${clientId ?? "all"}`, pageSize, filters, keyOf: (r) => r.id });
  const { setFilters } = list;
  useEffect(() => setFilters(filters), [filters, setFilters]);

  const columns = useMemo<Column<ActivityItem>[]>(() => {
    const cols: Column<ActivityItem>[] = [
      {
        key: "when",
        header: "When",
        render: (r) => (
          <span className={s.when}>
            <time dateTime={r.at}>{formatWhen(r.at)}</time>
            {ago(r.at) && <span className={s.sub}>{ago(r.at)}</span>}
          </span>
        ),
      },
      {
        key: "who",
        header: "Who",
        render: (r) => (
          <span className={s.who}>
            <span className={s.name}>{r.who.name}</span>
            {staffView && r.who.email && !r.who.you && r.who.email !== r.who.name && <span className={s.sub}>{r.who.email}</span>}
            {!r.who.you && <StatusPill size="sm" tone={r.who.via === "staff_bypass" ? "warning" : "neutral"} label={r.who.via === "staff_bypass" ? `${ROLE_LABELS[r.who.role] ?? r.who.role}, as ILP staff` : ROLE_LABELS[r.who.role] ?? r.who.role} />}
          </span>
        ),
      },
      {
        key: "what",
        header: "What",
        width: "wide",
        render: (r) => {
          const details = detailText(r.what.details);
          const fields = fieldsText(r.what.fields);
          return (
            <span className={s.what}>
              <span className={s.label}>{r.what.label}</span>
              {details && <span className={s.sub}>{details}</span>}
              {staffView && fields && <span className={s.sub}>{fields}</span>}
              <span className={s.sub}>{CATEGORY_LABELS[r.what.category] ?? r.what.category}</span>
            </span>
          );
        },
      },
    ];
    if (audience !== "member") {
      cols.push({
        key: "member",
        header: audience === "lawyer" ? "Client" : "Member",
        hideOnMobile: true,
        render: (r) =>
          r.member ? (
            memberHref ? <Link className={s.link} href={memberHref(r.member.id)}>{r.member.name}</Link> : r.member.name
          ) : (
            <span className={s.sub}>None</span>
          ),
      });
    }
    cols.push({
      key: "where",
      header: "Where",
      hideOnMobile: true,
      render: (r) => (
        <span className={s.what}>
          <span>{whereText(r)}</span>
          {staffView && r.where.route && <span className={s.mono}>{r.where.route}</span>}
        </span>
      ),
    });
    cols.push({ key: "how", header: "How", hideOnMobile: true, render: (r) => howText(r) || <span className={s.sub}>Not recorded</span> });
    return cols;
  }, [audience, staffView, memberHref]);

  const categoryOptions = [{ value: "", label: "Everything" }, ...CATEGORIES_FOR[audience].map((c) => ({ value: c, label: CATEGORY_LABELS[c] ?? c }))];
  const roleOptions = [{ value: "", label: "Anyone" }, ...ROLE_OPTIONS[audience].map((r) => ({ value: r, label: ROLE_LABELS[r] ?? r }))];
  const portalOptions = [{ value: "", label: "Anywhere" }, ...Object.entries(PORTAL_LABELS).map(([value, label]) => ({ value, label }))];
  const filtered = !!(list.activeQuery || category || portal || role || from || to);

  return (
    <div className={s.stack}>
      <div className={s.tools} role="search" aria-label="Filter activity">
        <SearchInput
          label="Search"
          placeholder={staffView ? "Name, email, action or screen" : "What happened"}
          value={list.query}
          onValueChange={list.setQuery}
        />
        <Select label="What" value={category} onChange={(e) => setCategory(e.target.value)} options={categoryOptions} />
        {ROLE_OPTIONS[audience].length > 0 && <Select label="Who" value={role} onChange={(e) => setRole(e.target.value)} options={roleOptions} />}
        {audience === "staff" && <Select label="Where" value={portal} onChange={(e) => setPortal(e.target.value)} options={portalOptions} />}
        <DateInput label="From" value={from} onChange={(e) => setFrom(e.target.value)} />
        <DateInput label="To" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <DataTable
        caption="Activity, newest first"
        columns={columns}
        rows={list.items}
        rowKey={(r) => r.id}
        loading={list.initialLoading}
        loadingMore={list.loadingMore}
        stale={list.stale}
        empty={
          <EmptyState
            title={filtered ? "Nothing matches these filters" : "No activity yet"}
            body={filtered ? "Clear a filter or pick other dates." : audience === "member" ? "Changes to your file, calls and messages appear here as they happen." : "Every change made in the portals appears here as it happens."}
          />
        }
      />
      <ListFooter list={list} audience={audience === "csm" ? "staff" : audience} endLabel={list.items.length ? "That is all the activity you can see." : null} />
    </div>
  );
}
