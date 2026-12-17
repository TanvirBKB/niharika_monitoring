"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { CalendarDays, Megaphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type Announcement = {
  id: string;
  title_en: string;
  title_bn: string;
  body_en: string;
  body_bn: string;
  type: string;
  is_published: boolean;
  created_at: string;
};

type Meeting = {
  id: string;
  title_en: string;
  title_bn: string;
  meeting_date: string;
  meeting_time: string;
  venue_en: string | null;
  venue_bn: string | null;
  status: string;
};

export function CommunicationsManagement() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [message, setMessage] = useState("");
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const [showMeeting, setShowMeeting] = useState(false);
  const [announcement, setAnnouncement] = useState({
    title_en: "",
    title_bn: "",
    body_en: "",
    body_bn: "",
    type: "general",
    is_published: true,
  });
  const [meeting, setMeeting] = useState({
    title_en: "",
    title_bn: "",
    meeting_date: "",
    meeting_time: "",
    venue_en: "",
    venue_bn: "",
    description_en: "",
    description_bn: "",
    agenda_en: "",
    agenda_bn: "",
  });

  async function load() {
    const response = await fetch("/api/admin/communications");
    const payload = await response.json();
    if (response.ok) {
      setAnnouncements(payload.announcements ?? []);
      setMeetings(payload.meetings ?? []);
    } else {
      setMessage(payload.error ?? "Could not load communications.");
    }
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      const response = await fetch("/api/admin/communications");
      const payload = await response.json();
      if (!active) return;
      if (response.ok) {
        setAnnouncements(payload.announcements ?? []);
        setMeetings(payload.meetings ?? []);
      } else {
        setMessage(payload.error ?? "Could not load communications.");
      }
    }
    void initialLoad();
    return () => { active = false; };
  }, []);

  async function createAnnouncement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/admin/communications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(announcement),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not create announcement.");
      return;
    }
    setMessage(bn ? "ঘোষণা সংরক্ষিত হয়েছে।" : "Announcement saved.");
    setShowAnnouncement(false);
    setAnnouncement({ title_en: "", title_bn: "", body_en: "", body_bn: "", type: "general", is_published: true });
    await load();
  }

  async function submitMeeting(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/admin/communications?action=meeting", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(meeting),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not create meeting.");
      return;
    }
    setMessage(bn ? "মিটিং সংরক্ষিত হয়েছে।" : "Meeting saved.");
    setShowMeeting(false);
    setMeeting({
      title_en: "",
      title_bn: "",
      meeting_date: "",
      meeting_time: "",
      venue_en: "",
      venue_bn: "",
      description_en: "",
      description_bn: "",
      agenda_en: "",
      agenda_bn: "",
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{bn ? "ঘোষণা ও মিটিং" : "Announcements and Meetings"}</h1>
        <p className="mt-1 text-sm text-slate-500">{bn ? "প্রকল্পের ঘোষণা ও সভার সময়সূচি পরিচালনা করুন।" : "Manage project announcements and meeting schedules."}</p>
      </div>

      {message && <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">{message}</div>}

      <div className="flex gap-3">
        <Button type="button" onClick={() => setShowAnnouncement((visible) => !visible)} className="bg-slate-900">
          <Megaphone className="h-4 w-4" />{bn ? "নতুন ঘোষণা" : "New Announcement"}
        </Button>
        <Button type="button" variant="outline" onClick={() => setShowMeeting((visible) => !visible)}>
          <CalendarDays className="h-4 w-4" />{bn ? "নতুন মিটিং" : "New Meeting"}
        </Button>
      </div>

      {showAnnouncement && (
        <Card>
          <CardHeader><CardTitle>{bn ? "ঘোষণা" : "Announcement"}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={createAnnouncement} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">English Title</label>
                <Input required value={announcement.title_en} onChange={(event) => setAnnouncement({ ...announcement, title_en: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Bangla Title</label>
                <Input required value={announcement.title_bn} onChange={(event) => setAnnouncement({ ...announcement, title_bn: event.target.value })} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">English Message</label>
                <textarea required className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" value={announcement.body_en} onChange={(event) => setAnnouncement({ ...announcement, body_en: event.target.value })} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Bangla Message</label>
                <textarea required className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" value={announcement.body_bn} onChange={(event) => setAnnouncement({ ...announcement, body_bn: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <select className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm" value={announcement.type} onChange={(event) => setAnnouncement({ ...announcement, type: event.target.value })}>
                  <option value="general">General</option>
                  <option value="contribution_reminder">Contribution Reminder</option>
                  <option value="meeting">Meeting</option>
                  <option value="construction_update">Construction Update</option>
                  <option value="important_notice">Important Notice</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={announcement.is_published} onChange={(event) => setAnnouncement({ ...announcement, is_published: event.target.checked })} />
                <span className="text-sm">Publish now</span>
              </div>
              <div className="md:col-span-2">
                <Button type="submit" className="bg-slate-900">Save Announcement</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showMeeting && (
        <Card>
          <CardHeader><CardTitle>{bn ? "মিটিং" : "Meeting"}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submitMeeting} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">English Title</label>
                <Input required value={meeting.title_en} onChange={(event) => setMeeting({ ...meeting, title_en: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Bangla Title</label>
                <Input required value={meeting.title_bn} onChange={(event) => setMeeting({ ...meeting, title_bn: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Date</label>
                <Input required type="date" value={meeting.meeting_date} onChange={(event) => setMeeting({ ...meeting, meeting_date: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Time</label>
                <Input required type="time" value={meeting.meeting_time} onChange={(event) => setMeeting({ ...meeting, meeting_time: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">English Venue</label>
                <Input value={meeting.venue_en} onChange={(event) => setMeeting({ ...meeting, venue_en: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Bangla Venue</label>
                <Input value={meeting.venue_bn} onChange={(event) => setMeeting({ ...meeting, venue_bn: event.target.value })} />
              </div>
              <div className="md:col-span-2">
                <Button type="submit" className="bg-slate-900">Save Meeting</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{bn ? "ঘোষণা" : "Announcements"}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {announcements.map((item) => (
              <div key={item.id} className="rounded-lg border border-slate-100 p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{bn ? item.title_bn : item.title_en}</p>
                  <Badge variant="secondary">{item.is_published ? "Published" : "Draft"}</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-600">{bn ? item.body_bn : item.body_en}</p>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{bn ? "মিটিং" : "Meetings"}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {meetings.map((item) => (
              <div key={item.id} className="rounded-lg border border-slate-100 p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{bn ? item.title_bn : item.title_en}</p>
                  <Badge variant="secondary" className="capitalize">{item.status}</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-600">{item.meeting_date} · {item.meeting_time}</p>
                <p className="text-sm text-slate-500">{bn ? item.venue_bn : item.venue_en}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
