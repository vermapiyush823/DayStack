import { Settings } from "lucide-react";
import { InstallPrompt } from "@/components/InstallPrompt";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
          Settings
        </h1>
        <p className="text-sm text-zinc-400">
          Targets, default focus timer, PWA installation, and non-negotiable
          habits.
        </p>
      </div>
      <InstallPrompt variant="banner" />
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <Settings className="h-4 w-4 text-zinc-300" />
            User Preferences Ready for Phase 2
          </CardTitle>
          <CardDescription className="text-xs text-zinc-400">
            Backed by <span className="font-mono">User.preferences</span> and{" "}
            <span className="font-mono">userPreferencesSchema</span>.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-zinc-500">
          Configure target weight, calorie &amp; protein goals, 50-minute timer
          defaults, and non-negotiables here in Phase 2.
        </CardContent>
      </Card>
    </div>
  );
}
