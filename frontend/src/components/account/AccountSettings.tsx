"use client"

import { useSyncExternalStore } from "react"
import { Tabs } from "@base-ui/react/tabs"
import {
  ComputerIcon,
  Shield01Icon,
  Notification01Icon,
  Settings01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useTheme } from "next-themes"
import { NotificationSettings } from "@/src/components/notifications/NotificationSettings"
import { FallAlertSettings } from "@/src/components/notifications/FallAlertSettings"
import { PasswordUpdateForm } from "@/src/components/auth/PasswordUpdateForm"
import { Button } from "@/src/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog"
import { Switch } from "@/src/components/ui/switch"

const sections = {
  appearance: { hash: "#settings", label: "Giao diện", icon: ComputerIcon },
  security: { hash: "#security", label: "Bảo mật", icon: Shield01Icon },
  notifications: {
    hash: "#notification-settings",
    label: "Thông báo",
    icon: Notification01Icon,
  },
} as const

type Section = keyof typeof sections

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

function readSettingsSection(): Section | null {
  const hash = window.location.hash
  if (hash === sections.appearance.hash) return "appearance"
  if (hash === sections.security.hash) return "security"
  if (hash === sections.notifications.hash) return "notifications"
  return null
}

function setSettingsSection(section: Section | null) {
  const url = new URL(window.location.href)
  url.hash = section ? sections[section].hash : ""
  window.history.replaceState(null, "", url)
  window.dispatchEvent(new Event("hashchange"))
}

function AppearanceSettings() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <div className="flex items-center justify-between gap-3 card-background rounded-card border bg-card p-4">
      <label
        htmlFor="account-theme"
        className="flex min-h-10 min-w-0 flex-1 items-center font-semibold"
      >
        Giao diện tối
      </label>
      <Switch
        id="account-theme"
        checked={resolvedTheme === "dark"}
        onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
      />
    </div>
  )
}

export function AccountSettings({
  admin,
  userId,
}: {
  admin: boolean
  userId: string
}) {
  const requestedSection = useSyncExternalStore(
    subscribeToHash,
    readSettingsSection,
    () => null
  )
  const activeSection =
    requestedSection === "notifications" && admin
      ? "appearance"
      : requestedSection
  const availableSections: Section[] = admin
    ? ["appearance", "security"]
    : ["appearance", "security", "notifications"]

  return (
    <Dialog
      open={activeSection !== null}
      onOpenChange={(open) => setSettingsSection(open ? "appearance" : null)}
    >
      <DialogTrigger
        render={
          <Button
            size="lg"
            className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 gap-2 rounded-full px-4 shadow-md sm:right-6 sm:bottom-6"
          />
        }
      >
        <HugeiconsIcon
          icon={Settings01Icon}
          aria-hidden="true"
          className="size-5"
        />
        Cài đặt
      </DialogTrigger>
      <DialogContent className="max-w-3xl gap-5">
        <DialogHeader>
          <DialogTitle>Cài đặt</DialogTitle>
          <DialogDescription className="sr-only">
            Tùy chỉnh Hestia trên thiết bị này.
          </DialogDescription>
        </DialogHeader>
        <Tabs.Root
          orientation="vertical"
          value={activeSection ?? "appearance"}
          onValueChange={(value) => {
            if (value === "appearance" || value === "security" || value === "notifications") {
              setSettingsSection(value)
            }
          }}
          className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-5"
        >
          <Tabs.List
            activateOnFocus
            aria-label="Danh mục cài đặt"
            className="flex flex-col gap-1 rounded-card border bg-surface-secondary p-1.5 sm:p-2"
          >
            {availableSections.map((section) => {
              const { label, icon } = sections[section]
              return (
                <Tabs.Tab
                  key={section}
                  value={section}
                  render={
                    <Button
                      variant="ghost"
                      className="size-10 gap-2 px-0 text-muted-foreground sm:w-full sm:justify-start sm:px-3 data-active:bg-brand-soft data-active:font-semibold data-active:text-brand-ink"
                    />
                  }
                >
                  <HugeiconsIcon
                    icon={icon}
                    aria-hidden="true"
                    className="size-5"
                  />
                  <span className="max-sm:sr-only">{label}</span>
                </Tabs.Tab>
              )
            })}
          </Tabs.List>
          <Tabs.Panel value="appearance" className="min-w-0 space-y-3">
            <h2 className="font-semibold">{sections.appearance.label}</h2>
            <AppearanceSettings />
          </Tabs.Panel>
          <Tabs.Panel value="security" className="min-w-0 space-y-3">
            <h2 className="font-semibold">Đổi mật khẩu</h2>
            <PasswordUpdateForm />
          </Tabs.Panel>
          {!admin && (
            <Tabs.Panel value="notifications" className="min-w-0 space-y-3">
              <h2 className="font-semibold">{sections.notifications.label}</h2>
              <NotificationSettings userId={userId} />
              <FallAlertSettings key={userId} userId={userId} />
            </Tabs.Panel>
          )}
        </Tabs.Root>
      </DialogContent>
    </Dialog>
  )
}
