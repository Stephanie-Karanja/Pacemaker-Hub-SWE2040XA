import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, Circle, Megaphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BackBar, Field, RedButton, Screen, Title, inputCls } from "@/components/app/ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { AUDIENCES, audienceLabel, formatShortDate, formatTime, type Audience } from "@/lib/domain";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/coordinator/announcements/new")({
  head: () => ({ meta: [{ title: "New Announcement — Pacemaker Hub" }] }),
  component: NewAnnouncement,
});

function NewAnnouncement() {
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState<Audience | null>(null);
  const [later, setLater] = useState(false);
  const [when, setWhen] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const send = useMutation({
    mutationFn: async () => {
      const sendAt = later ? new Date(when) : new Date();
      const { error } = await supabase.from("announcements").insert({ message: message.trim(), audience: audience!, send_at: sendAt.toISOString(), created_by: me.id });
      if (error) throw error;
      return sendAt;
    },
    onSuccess: async (sendAt) => {
      await qc.invalidateQueries({ queryKey: ["announcements"] });
      toast.success(later ? `Scheduled for ${formatShortDate(sendAt)}, ${formatTime(sendAt)}.` : `Announcement sent to ${audienceLabel[audience!]}.`);
      navigate({ to: "/coordinator/announcements/recent" });
    },
    onError: () => toast.error("Couldn't send the announcement. Try again."),
  });

  function submit() {
    if (!message.trim()) return setErr("Write your announcement first.");
    if (!audience) return setErr("Choose who should receive it.");
    if (later && (!when || new Date(when) <= new Date())) return setErr("Pick a time in the future.");
    setErr(null);
    if (later) send.mutate();
    else setConfirm(true);
  }

  return (
    <Screen>
      <BackBar to="/coordinator/announcements" />
      <Title icon={<Megaphone />}>Make Your Voice Heard</Title>
      <div className="space-y-5">
        <Field label="Your announcement">
          <textarea className={inputCls + " min-h-32"} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <div>
          <p className="mb-2 font-bold">Who do you want to receive the announcement?</p>
          <div className="space-y-1">
            {AUDIENCES.map((a) => (
              <button key={a} type="button" onClick={() => setAudience(a)} className="flex w-full items-center gap-2 py-1.5">
                {audience === a ? <CircleCheck className="size-5 text-primary" /> : <Circle className="size-5 text-muted-foreground" />}
                {audienceLabel[a]}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setLater(false)} className={"rounded-sm border py-2 text-sm font-bold " + (!later ? "border-primary bg-primary text-primary-foreground" : "")}>SEND NOW</button>
          <button type="button" onClick={() => setLater(true)} className={"rounded-sm border py-2 text-sm font-bold " + (later ? "border-primary bg-primary text-primary-foreground" : "")}>SCHEDULE FOR LATER</button>
        </div>
        {later && (
          <Field label="Send at">
            <input type="datetime-local" className={inputCls} value={when} onChange={(e) => setWhen(e.target.value)} />
          </Field>
        )}
        {err && <p className="text-primary">{err}</p>}
        <RedButton type="button" loading={send.isPending} onClick={submit}>SEND</RedButton>
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send now?</AlertDialogTitle>
            <AlertDialogDescription>This will go to {audience ? audienceLabel[audience] : ""} straight away.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => send.mutate()}>SEND</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Screen>
  );
}
