"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { Camera, PauseCircle, ScrollText, Trash2 } from "lucide-react";
import { api, type DeletionCheck } from "@/lib/api";
import { clearSession } from "@/lib/auth";
import { errorText, useT } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { MAX_PHOTO_MB } from "@/lib/validation";
import { Avatar } from "@/components/account";
import { CardsSkeleton } from "@/components/skeleton";
import { Button, Card, ErrorState, Field, Input, PageHeader } from "@/components/common";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** My account: change the profile picture, or delete the account (or pause it while orders are still open). */
export default function ProfilePage() {
  const router = useRouter();
  const { t } = useT();
  const { state, reload, setData } = useLoad(() => api.myAddress());
  const fileRef = useRef<HTMLInputElement>(null);
  const [savingPhoto, setSavingPhoto] = useState(false);
  // Before deleting, the API says whether it is possible: not while packages or shipments are still open.
  const [check, setCheck] = useState<DeletionCheck | null>(null);
  const [checking, setChecking] = useState(false);
  // Delete or pause: the dialog asks for the password to be sure it is really them.
  const [confirm, setConfirm] = useState<"delete" | "pause" | null>(null);
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const deleted = useRef(false);

  // After the account is deleted: clear the session when we have left the account area.
  useEffect(() => () => {
    if (deleted.current) clearSession();
  }, []);

  async function changePhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error(t("v.photoType"));
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return toast.error(t("v.photoSize"));
    setSavingPhoto(true);
    try {
      const photo_url = await api.setMyPhoto(file);
      setData((d) => ({ ...d, photo_url }));
      toast.success(t("toast.photoUpdated"));
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setSavingPhoto(false);
      if (fileRef.current) fileRef.current.value = ""; // the same file can be picked again
    }
  }

  async function removePhoto() {
    setSavingPhoto(true);
    try {
      await api.removeMyPhoto();
      setData((d) => ({ ...d, photo_url: null }));
      toast.success(t("toast.photoRemoved"));
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setSavingPhoto(false);
    }
  }

  async function startDelete() {
    setChecking(true);
    try {
      const result = await api.deletionCheck();
      setCheck(result);
      if (result.can_delete) setConfirm("delete");
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setChecking(false);
    }
  }

  async function leave(e: React.MouseEvent) {
    e.preventDefault(); // keep the dialog open until the request finishes
    setDeleting(true);
    try {
      if (confirm === "pause") await api.deactivateMyAccount(password);
      else await api.deleteMyAccount(password);
      toast.success(t(confirm === "pause" ? "toast.accountPaused" : "toast.accountDeleted"));
      // Go home first; the session is cleared once this page is gone (see the effect above),
      // otherwise the account layout sees no session and sends us to the login page instead.
      deleted.current = true;
      router.replace("/");
    } catch (err) {
      toast.error(errorText(err, t));
      setDeleting(false);
    }
  }

  const header = <PageHeader title={t("profile.title")} description={t("profile.description")} />;

  if (state.status === "loading") return <>{header}<CardsSkeleton count={2} /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  const me = state.data;

  return (
    <>
      {header}
      <div className="space-y-6">
        <Card>
          <div className="flex flex-wrap items-center gap-5">
            <Avatar name={me.name} photoUrl={me.photo_url} size={96} />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-lg font-semibold">{me.name}</p>
              <p className="text-sm text-slate-500">
                {t("landing.hero.poBox")}: <span dir="ltr">{me.po_box_number}</span>
              </p>
              <p className="text-xs text-slate-400">{t("receive.photoHint", { mb: MAX_PHOTO_MB })}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => changePhoto(e.target.files?.[0])} />
              <Button onClick={() => fileRef.current?.click()} loading={savingPhoto}>
                {!savingPhoto && <Camera className="size-4" aria-hidden />}
                {t("profile.changePhoto")}
              </Button>
              {me.photo_url && (
                <Button variant="secondary" onClick={removePhoto} disabled={savingPhoto}>
                  {t("profile.removePhoto")}
                </Button>
              )}
            </div>
          </div>
        </Card>

        <Link href="/rules" className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700 hover:border-brand-300">
          <ScrollText className="size-5 text-brand-600" aria-hidden />
          {t("rules.link")}
        </Link>

        {/* Danger zone: deleting the account can't be undone. */}
        <section className="rounded-xl border border-red-200 bg-red-50/50 p-5">
          <h2 className="font-semibold text-red-700">{t("profile.delete.title")}</h2>
          <p className="mt-1 text-sm text-slate-600">{t("profile.delete.text")}</p>
          <p className="mt-1 text-sm text-slate-500">{t("profile.delete.rule")}</p>
          <Button variant="danger" className="mt-4" onClick={startDelete} loading={checking}>
            {!checking && <Trash2 className="size-4" aria-hidden />}
            {t("profile.delete.button")}
          </Button>
          {/* Orders still open: it can't be deleted yet, but it can be paused. */}
          {check && !check.can_delete && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
              <p className="font-medium text-amber-800">{t("profile.delete.blocked")}</p>
              <ul className="mt-1 list-disc ps-5 text-amber-800">
                {check.packages_waiting > 0 && <li>{t("profile.delete.packages", { n: check.packages_waiting })}</li>}
                {check.shipments_open > 0 && <li>{t("profile.delete.shipments", { n: check.shipments_open })}</li>}
              </ul>
              <p className="mt-2 text-slate-600">{t("profile.pause.text")}</p>
              <Button variant="secondary" className="mt-3" onClick={() => setConfirm("pause")}>
                <PauseCircle className="size-4" aria-hidden />
                {t("profile.pause.button")}
              </Button>
            </div>
          )}
        </section>
      </div>

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(o) => {
          if (deleting || o) return;
          setConfirm(null);
          setPassword("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t(confirm === "pause" ? "profile.pause.confirmTitle" : "profile.delete.confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t(confirm === "pause" ? "profile.pause.confirmText" : "profile.delete.confirmText")}</AlertDialogDescription>
          </AlertDialogHeader>
          <Field label={t("login.password")}>
            <Input type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={leave} disabled={deleting || !password} variant={confirm === "pause" ? "default" : "destructive"}>
              {deleting && <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
              {t(confirm === "pause" ? "profile.pause.confirm" : "profile.delete.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
