"use client";

import { useState } from "react";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Ban, Check, KeyRound, MoreHorizontal, Pencil, Plus, ShieldCheck, Trash2, UserCheck, Users as UsersIcon, Truck, X } from "lucide-react";
import { api, type ManagedUser, type Role } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { errorText, useT, type MessageKey } from "@/lib/i18n";
import { useLoad } from "@/lib/useLoad";
import { ROLE_PERMISSIONS, ROLES, blockedReason, type UserAction } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { ZONES, zoneLabel, zoneName } from "@/lib/zones";
import {
  LIMITS,
  passwordResetSchema,
  userCreateSchema,
  userEditSchema,
  type PasswordResetForm,
  type UserCreateForm,
  type UserEditForm,
} from "@/lib/validation";
import { TableSkeleton } from "@/components/skeleton";
import { Button, EmptyState, ErrorState, Field, Input, PageHeader, Select, shortDate } from "@/components/common";
import { Badge } from "@/components/ui/badge";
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Filter = "all" | "staff" | "driver" | "customer" | "banned";
const FILTERS: Filter[] = ["all", "staff", "driver", "customer", "banned"];

/** Which dialog is open, and for which user. */
type DialogState =
  | { kind: "create" }
  | { kind: "edit" | "reset" | "ban" | "unban" | "delete"; user: ManagedUser }
  | null;

const ROLE_COLOR: Record<Role, string> = {
  staff: "bg-brand-100 text-brand-800",
  driver: "bg-sky-100 text-sky-800",
  customer: "bg-slate-100 text-slate-700",
};

export default function UsersPage() {
  const { t, locale } = useT();
  const { session } = useSession();
  const { state, reload, setData } = useLoad(() => api.listUsers());
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<DialogState>(null);

  const isMe = (u: ManagedUser) => session?.user.phone === u.phone;
  const replaceUser = (u: ManagedUser) => setData((list) => list.map((x) => (x.id === u.id ? u : x)));

  const header = (
    <PageHeader
      title={t("users.title")}
      description={t("users.description")}
      action={
        <Button onClick={() => setDialog({ kind: "create" })}>
          <Plus className="size-4" aria-hidden />
          {t("users.new")}
        </Button>
      }
    />
  );

  if (state.status === "loading") return <>{header}<TableSkeleton cols={5} /></>;
  if (state.status === "error") return <>{header}<ErrorState message={errorText(state.error, t)} onRetry={reload} /></>;

  const users = state.data;
  // Safety rules (lib/permissions.ts): why an action is disabled for this user, or null.
  const blocked = (action: UserAction, u: ManagedUser) => blockedReason(action, u, users, session?.user.phone);
  const q = search.trim().toLowerCase();
  const rows = users
    .filter((u) => (filter === "all" ? true : filter === "banned" ? !u.is_active : u.role === filter))
    .filter((u) => !q || u.name.toLowerCase().includes(q) || u.phone.includes(q));

  const stats = [
    { label: t("users.stats.total"), value: users.length, icon: UsersIcon },
    { label: t("users.stats.staff"), value: users.filter((u) => u.role === "staff").length, icon: ShieldCheck },
    { label: t("users.stats.drivers"), value: users.filter((u) => u.role === "driver").length, icon: Truck },
    { label: t("users.stats.banned"), value: users.filter((u) => !u.is_active).length, icon: Ban },
  ];

  return (
    <>
      {header}

      {/* Numbers at a glance */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-xl bg-card p-4 shadow-sm ring-1 ring-foreground/10">
            <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <s.icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-2xl font-semibold leading-none">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters + search */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1" role="tablist">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                filter === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`users.filter.${f}`)}
            </button>
          ))}
        </div>
        <div className="w-full sm:w-72">
          <Input placeholder={t("users.search")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {users.length === 0 ? (
        <EmptyState title={t("users.empty")} description={t("users.emptyHint")} />
      ) : rows.length === 0 ? (
        <EmptyState title={t("common.noResults")} description={t("common.noResultsFor", { q: search })} />
      ) : (
        <div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
          <Table>
            <TableHeader className="bg-muted/60">
              <TableRow className="[&>th]:px-4 [&>th]:text-start [&>th]:text-xs [&>th]:text-muted-foreground">
                <TableHead>{t("users.col.name")}</TableHead>
                <TableHead>{t("users.col.role")}</TableHead>
                <TableHead>{t("users.col.status")}</TableHead>
                <TableHead>{t("users.col.joined")}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.id} className={cn("[&>td]:px-4 [&>td]:py-3", !u.is_active && "opacity-70")}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} />
                      <div>
                        <p className="font-medium">
                          {u.name}
                          {isMe(u) && (
                            <span className="ms-2 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              {t("users.you")}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          <span dir="ltr">{u.phone}</span>
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={cn("border-transparent", ROLE_COLOR[u.role])}>
                      {t(`users.role.${u.role}`)}
                    </Badge>
                    {u.role === "driver" && (
                      <span className="mt-1 block text-xs text-muted-foreground">{zoneName(u.zone, locale) ?? t("zones.none")}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "border-transparent",
                        u.is_active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700",
                      )}
                    >
                      {u.is_active ? t("users.status.active") : t("users.status.banned")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{shortDate(u.created_at, locale)}</TableCell>
                  <TableCell className="text-end">
                    <DropdownMenu dir={locale === "ar" ? "rtl" : "ltr"}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="size-9 px-0" aria-label={t("users.actions", { name: u.name })}>
                          <MoreHorizontal className="size-4" aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuItem onSelect={() => setDialog({ kind: "edit", user: u })}>
                          <Pencil aria-hidden /> {t("users.edit")}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setDialog({ kind: "reset", user: u })}>
                          <KeyRound aria-hidden /> {t("users.resetPassword")}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {u.is_active ? (
                          <DropdownMenuItem disabled={!!blocked("ban", u)} onSelect={() => setDialog({ kind: "ban", user: u })}>
                            <Ban aria-hidden /> {t("users.ban")}
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onSelect={() => setDialog({ kind: "unban", user: u })}>
                            <UserCheck aria-hidden /> {t("users.unban")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          variant="destructive"
                          disabled={!!blocked("delete", u)}
                          onSelect={() => setDialog({ kind: "delete", user: u })}
                        >
                          <Trash2 aria-hidden /> {t("users.delete")}
                        </DropdownMenuItem>
                        {/* Say why something is greyed out, instead of leaving the user guessing. */}
                        {blocked("delete", u) && (
                          <p className="px-2 pt-1 pb-1.5 text-xs leading-snug text-muted-foreground">{t(blocked("delete", u)!)}</p>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <PermissionsCard />

      {/* ---------- Dialogs ---------- */}
      {dialog?.kind === "create" && (
        <CreateUserDialog
          onClose={() => setDialog(null)}
          onCreated={(u) => {
            setData((list) => [u, ...list]);
            toast.success(t("toast.userCreated", { name: u.name }));
          }}
        />
      )}
      {dialog?.kind === "edit" && (
        <EditUserDialog
          user={dialog.user}
          roleLocked={blocked("changeRole", dialog.user)}
          onClose={() => setDialog(null)}
          onSaved={(u) => {
            replaceUser(u);
            toast.success(t("toast.userUpdated"));
          }}
        />
      )}
      {dialog?.kind === "reset" && (
        <ResetPasswordDialog
          user={dialog.user}
          onClose={() => setDialog(null)}
          onDone={() => toast.success(t("toast.passwordReset", { name: dialog.user.name }))}
        />
      )}
      {(dialog?.kind === "ban" || dialog?.kind === "unban" || dialog?.kind === "delete") && (
        <ConfirmDialog
          kind={dialog.kind}
          user={dialog.user}
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            const u = dialog.user;
            if (dialog.kind === "delete") {
              await api.deleteUser(u.id);
              setData((list) => list.filter((x) => x.id !== u.id));
              toast.success(t("toast.userDeleted", { name: u.name }));
            } else {
              const banned = dialog.kind === "ban";
              replaceUser(await api.updateUser(u.id, { is_active: !banned }));
              toast.success(t(banned ? "toast.userBanned" : "toast.userUnbanned", { name: u.name }));
            }
          }}
        />
      )}
    </>
  );
}

/** Circle with the first letters of the name, colored by the name. */
function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  const colors = ["bg-brand-100 text-brand-800", "bg-sky-100 text-sky-800", "bg-emerald-100 text-emerald-800", "bg-amber-100 text-amber-800", "bg-fuchsia-100 text-fuchsia-800"];
  const color = colors[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length];
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold", color)} aria-hidden>
      {initials}
    </span>
  );
}

function CreateUserDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (u: ManagedUser) => void }) {
  const { t } = useT();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    control,
  } = useForm<UserCreateForm>({ resolver: zodResolver(userCreateSchema), defaultValues: { role: "driver", zone: "" } });
  const role = useWatch({ control, name: "role" });

  async function onSubmit(values: UserCreateForm) {
    try {
      onCreated(await api.createUser({ ...values, zone: values.role === "driver" ? values.zone : null }));
      onClose();
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("users.form.createTitle")}</DialogTitle>
          <DialogDescription>{t("users.form.createText")}</DialogDescription>
        </DialogHeader>
        <form id="create-user" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Field label={t("users.form.name")} error={errors.name?.message}>
            <Input invalid={!!errors.name} autoComplete="off" maxLength={LIMITS.name} {...register("name")} />
          </Field>
          <Field label={t("users.form.phone")} error={errors.phone?.message}>
            <Input dir="ltr" inputMode="tel" placeholder="07XXXXXXXXX" invalid={!!errors.phone} autoComplete="off" {...register("phone")} />
          </Field>
          <Field label={t("users.form.password")} error={errors.password?.message} hint={t("users.form.passwordHint")}>
            <Input type="password" dir="ltr" invalid={!!errors.password} autoComplete="new-password" maxLength={LIMITS.password} {...register("password")} />
          </Field>
          <Field label={t("users.form.role")}>
            <Select {...register("role")}>
              <option value="driver">{t("users.role.driver")}</option>
              <option value="staff">{t("users.role.staff")}</option>
            </Select>
          </Field>
          <DriverZoneField role={role} register={register("zone")} error={errors.zone?.message} />
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="create-user" loading={isSubmitting}>
            {t("users.form.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditUserDialog({
  user,
  roleLocked,
  onClose,
  onSaved,
}: {
  user: ManagedUser;
  /** Why the role can't be changed (safety rules), or null. */
  roleLocked: MessageKey | null;
  onClose: () => void;
  onSaved: (u: ManagedUser) => void;
}) {
  const { t } = useT();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    control,
  } = useForm<UserEditForm>({
    resolver: zodResolver(userEditSchema),
    defaultValues: { name: user.name, phone: user.phone, role: user.role, zone: user.zone ?? "" },
  });
  const role = useWatch({ control, name: "role" });

  async function onSubmit(values: UserEditForm) {
    try {
      onSaved(await api.updateUser(user.id, { ...values, zone: values.role === "driver" ? values.zone : null }));
      onClose();
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("users.form.editTitle")}</DialogTitle>
          <DialogDescription>{user.name}</DialogDescription>
        </DialogHeader>
        <form id="edit-user" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Field label={t("users.form.name")} error={errors.name?.message}>
            <Input invalid={!!errors.name} maxLength={LIMITS.name} {...register("name")} />
          </Field>
          <Field label={t("users.form.phone")} error={errors.phone?.message}>
            <Input dir="ltr" inputMode="tel" invalid={!!errors.phone} {...register("phone")} />
          </Field>
          <Field label={t("users.form.role")} hint={roleLocked ? t(roleLocked) : undefined}>
            {/* Locked for customers, your own account and the last active staff member (lib/permissions.ts). */}
            <Select disabled={!!roleLocked} {...register("role")}>
              {user.role === "customer" && <option value="customer">{t("users.role.customer")}</option>}
              <option value="driver">{t("users.role.driver")}</option>
              <option value="staff">{t("users.role.staff")}</option>
            </Select>
          </Field>
          <DriverZoneField role={role} register={register("zone")} error={errors.zone?.message} />
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="edit-user" loading={isSubmitting}>
            {t("users.form.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({ user, onClose, onDone }: { user: ManagedUser; onClose: () => void; onDone: () => void }) {
  const { t } = useT();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordResetForm>({ resolver: zodResolver(passwordResetSchema) });

  async function onSubmit(values: PasswordResetForm) {
    try {
      await api.resetUserPassword(user.id, values.password);
      onDone();
      onClose();
    } catch (err) {
      toast.error(errorText(err, t));
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("users.reset.title")}</DialogTitle>
          <DialogDescription>{t("users.reset.text", { name: user.name })}</DialogDescription>
        </DialogHeader>
        <form id="reset-password" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Field label={t("users.form.password")} error={errors.password?.message} hint={t("users.form.passwordHint")}>
            <Input type="password" dir="ltr" invalid={!!errors.password} autoComplete="new-password" maxLength={LIMITS.password} {...register("password")} />
          </Field>
          <Field label={t("users.form.confirmPassword")} error={errors.confirm?.message}>
            <Input type="password" dir="ltr" invalid={!!errors.confirm} autoComplete="new-password" {...register("confirm")} />
          </Field>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="reset-password" loading={isSubmitting}>
            {t("users.form.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ConfirmDialog({
  kind,
  user,
  onClose,
  onConfirm,
}: {
  kind: "ban" | "unban" | "delete";
  user: ManagedUser;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const danger = kind !== "unban";

  async function run(e: React.MouseEvent) {
    e.preventDefault(); // keep the dialog open until the request finishes
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      toast.error(errorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  const action: Record<typeof kind, MessageKey> = { ban: "users.ban", unban: "users.unban", delete: "users.delete" };

  return (
    <AlertDialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(`users.${kind}.title`, { name: user.name })}</AlertDialogTitle>
          <AlertDialogDescription>{t(`users.${kind}.text`)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={run}
            disabled={busy}
            className={cn(danger && "bg-destructive text-white hover:bg-destructive/90")}
          >
            {busy && (
              <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
            )}
            {t(action[kind])}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** What each role can do: ✓ / ✗ per role, with words for screen readers (never color alone). */
function PermissionsCard() {
  const { t } = useT();
  return (
    <section className="mt-8 overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
      <div className="px-5 pt-5 pb-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="size-4 text-brand-600" aria-hidden />
          {t("users.perm.title")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("users.perm.subtitle")}</p>
      </div>
      <Table>
        <TableHeader className="bg-muted/60">
          <TableRow className="[&>th]:px-5 [&>th]:text-xs [&>th]:text-muted-foreground">
            <TableHead>{t("users.perm.action")}</TableHead>
            {ROLES.map((r) => (
              <TableHead key={r} className="text-center">
                {t(`users.role.${r}`)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {ROLE_PERMISSIONS.map((p) => (
            <TableRow key={p.label} className="[&>td]:px-5 [&>td]:py-2.5">
              <TableCell className="whitespace-normal">{t(p.label)}</TableCell>
              {ROLES.map((r) => {
                const ok = p.roles.includes(r);
                return (
                  <TableCell key={r} className="text-center">
                    <span
                      className={cn(
                        "inline-flex size-6 items-center justify-center rounded-full",
                        ok ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400",
                      )}
                      title={ok ? t("users.perm.allowed") : t("users.perm.denied")}
                    >
                      {ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
                      <span className="sr-only">{ok ? t("users.perm.allowed") : t("users.perm.denied")}</span>
                    </span>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="border-t border-slate-200 px-5 py-4">
        <h3 className="text-sm font-semibold">{t("users.rules.title")}</h3>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-muted-foreground">
          <li>{t("users.rules.self")}</li>
          <li>{t("users.rules.lastStaff")}</li>
          <li>{t("users.rules.customerRole")}</li>
        </ul>
      </div>
    </section>
  );
}

/** Drivers only: the zone they deliver in. Hidden for staff accounts. */
function DriverZoneField({ role, register, error }: { role: string; register: UseFormRegisterReturn<"zone">; error?: string }) {
  const { t, locale } = useT();
  if (role !== "driver") return null;
  return (
    <Field label={t("zones.driverLabel")} error={error} hint={t("zones.driverHint")}>
      <Select invalid={!!error} {...register}>
        <option value="">{t("zones.choose")}</option>
        {ZONES.map((z) => (
          <option key={z.id} value={z.id}>
            {zoneLabel(z, locale)}
          </option>
        ))}
      </Select>
    </Field>
  );
}
