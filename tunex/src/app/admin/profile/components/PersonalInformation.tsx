"use client";

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Edit, Save, X, ShieldAlert, CalendarIcon } from "lucide-react";
import PhoneInput from "./PhoneInput";
import TimezoneSelect from "@/components/ui/timezone-select";
import { getTimezoneLabel } from "@/lib/timezone";
import { updateAdminProfile } from "../../actions/profile";

const BLOCKED_PHONE_PREFIXES = ["+92", "+880"];

interface AdminProfile {
  id: string;
  username: string | null;
  phone: string | null;
  gender: string | null;
  date_of_birth: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  language: string;
  timezone: string;
}

interface AdminAccount {
  id: string;
  full_name: string;
  email: string;
}

interface PersonalInformationProps {
  profile: AdminProfile;
  adminAccount: AdminAccount;
  onRefresh: () => void;
}

export default function PersonalInformation({ profile, adminAccount, onRefresh }: PersonalInformationProps) {
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    full_name: adminAccount.full_name,
    username: profile.username || "",
    phone: profile.phone || "",
    gender: profile.gender || "",
    date_of_birth: profile.date_of_birth || "",
    country: profile.country || "",
    state: profile.state || "",
    city: profile.city || "",
    address: profile.address || "",
    language: profile.language || "en",
    timezone: profile.timezone || "UTC",
  });
  const [phoneValid, setPhoneValid] = useState<boolean>(true);
  const [phoneError, setPhoneError] = useState<string>("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const handlePhoneChange = useCallback((value: string) => {
    setFormData((prev) => ({ ...prev, phone: value }));
  }, []);

  const handlePhoneValidationChange = useCallback((isValid: boolean, error?: string) => {
    setPhoneValid(isValid);
    setPhoneError(error || "");
  }, []);

  const handleSave = async () => {
    if (!phoneValid) {
      toast.error("Please enter a valid phone number before saving");
      return;
    }

    if (formData.phone && BLOCKED_PHONE_PREFIXES.some((prefix) => formData.phone.startsWith(prefix))) {
      toast.error("Phone numbers from this region are not supported");
      return;
    }

    setSaving(true);
    setSaveStatus("saving");
    setSaveError(null);

    try {
      const result = await updateAdminProfile({
        full_name: formData.full_name,
        username: formData.username,
        phone: formData.phone || null,
        gender: formData.gender,
        date_of_birth: formData.date_of_birth || null,
        country: formData.country,
        state: formData.state,
        city: formData.city,
        address: formData.address,
        language: formData.language,
        timezone: formData.timezone,
      });

      if (!result.success) {
        throw new Error(result.error || "Failed to save");
      }

      setSaveStatus("success");
      toast.success("Personal information updated successfully");
      setEditDialogOpen(false);
      onRefresh();

      setTimeout(() => {
        setSaveStatus("idle");
      }, 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update personal information";
      setSaveStatus("error");
      setSaveError(message);
      toast.error(message);

      setTimeout(() => {
        setSaveStatus("idle");
        setSaveError(null);
      }, 5000);
    } finally {
      setSaving(false);
    }
  };

  const saveButtonLabel = saveStatus === "saving"
    ? "Saving..."
    : saveStatus === "success"
      ? "Saved ✓"
      : saveStatus === "error"
        ? "Retry"
        : "Save Changes";

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-tx-heading">Personal Information</CardTitle>
            <CardDescription className="text-violet-300/70">
              Update your personal details and contact information
            </CardDescription>
          </div>
          <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="border-violet-500/20 bg-violet-950/40 text-violet-200 hover:bg-violet-900/40 hover:text-white">
                <Edit className="w-4 h-4 mr-2 text-cyan-400" />
                Edit
              </Button>
            </DialogTrigger>
            <DialogContent
              className="bg-[#080d22]/95 border-violet-500/30 text-slate-100 max-w-3xl max-h-[90vh] overflow-y-auto scrollbar-hidden shadow-2xl shadow-cyan-950/50 backdrop-blur-2xl rounded-2xl"
            >
              <DialogHeader>
                <div className="flex items-center gap-3 mb-1">
                  <div className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400">
                    <Edit className="size-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                      Edit Personal Information
                    </DialogTitle>
                    <CardDescription className="text-violet-300/60 text-xs">
                      Update your administrator profile, regional settings, and contact channels
                    </CardDescription>
                  </div>
                </div>
              </DialogHeader>
              <div className="space-y-8 py-6">
                <div className="grid gap-8 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                </div>

                <div className="grid gap-8 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      value={adminAccount.email}
                      disabled
                      className="bg-violet-950/40 border-violet-500/20 opacity-50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    {formData.phone && BLOCKED_PHONE_PREFIXES.some((prefix) => formData.phone.startsWith(prefix)) && (
                      <div className="flex items-center gap-2 rounded-md border border-cyan-500/30 bg-cyan-500/10 p-2 text-xs text-cyan-300">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>This number belongs to a restricted region and cannot be saved.</span>
                      </div>
                    )}
                    <PhoneInput
                      value={formData.phone}
                      onChange={handlePhoneChange}
                      onValidationChange={handlePhoneValidationChange}
                    />
                    {!phoneValid && phoneError && (
                      <p className="text-xs text-cyan-400 mt-1">{phoneError}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-8 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value) => setFormData({ ...formData, gender: value })}
                    >
                      <SelectTrigger className="bg-violet-950/40 border-violet-500/20">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#111A32] border-violet-500/20">
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                        <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Date of Birth</Label>
                    <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-between font-normal bg-violet-950/40 border-violet-500/20 text-tx-primary hover:bg-violet-950/30",
                            !formData.date_of_birth && "text-violet-300/50"
                          )}
                        >
                          {formData.date_of_birth ? format(new Date(formData.date_of_birth), "dd-MM-yyyy") : "Pick a date"}
                          <CalendarIcon className="h-4 w-4 opacity-70" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 bg-[#111A32] border-violet-500/20" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.date_of_birth ? new Date(formData.date_of_birth) : undefined}
                          onSelect={(date) => {
                            if (date) {
                              setFormData({ ...formData, date_of_birth: format(date, "yyyy-MM-dd") });
                            } else {
                              setFormData({ ...formData, date_of_birth: "" });
                            }
                            setCalendarOpen(false);
                          }}
                          disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                          classNames={{
                            root: "bg-[#111A32] text-tx-primary",
                            month: "text-tx-primary",
                            caption_label: "text-tx-primary",
                            dropdown: "bg-[#111A32] text-tx-primary",
                              day_button: "text-tx-primary hover:bg-violet-500/10",
                              weekday: "text-violet-300/70",
                              selected: "bg-cyan-600 text-tx-primary hover:bg-cyan-700",
                            today: "bg-muted text-foreground",
                            outside: "text-violet-300/50",
                            disabled: "text-violet-300/30 opacity-50",
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                <div className="grid gap-8 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="country">Country</Label>
                    <Input
                      id="country"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="bg-violet-950/40 border-violet-500/20"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="bg-violet-950/40 border-violet-500/20 min-h-[80px]"
                  />
                </div>

                <div className="grid gap-8 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select
                      value={formData.language}
                      onValueChange={(value) => setFormData({ ...formData, language: value })}
                    >
                      <SelectTrigger className="bg-violet-950/40 border-violet-500/20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#111A32] border-violet-500/20">
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                        <SelectItem value="de">German</SelectItem>
                        <SelectItem value="it">Italian</SelectItem>
                        <SelectItem value="pt">Portuguese</SelectItem>
                        <SelectItem value="zh">Chinese</SelectItem>
                        <SelectItem value="ja">Japanese</SelectItem>
                        <SelectItem value="ko">Korean</SelectItem>
                        <SelectItem value="ar">Arabic</SelectItem>
                        <SelectItem value="hi">Hindi</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <TimezoneSelect
                      value={formData.timezone}
                      onValueChange={(value) => setFormData({ ...formData, timezone: value })}
                    />
                  </div>
                </div>

                {saveStatus === "error" && saveError && (
                  <div className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    {saveError}
                  </div>
                )}

                <div className="flex gap-2.5 justify-end pt-4 border-t border-violet-500/20">
                  <Button
                    variant="outline"
                    onClick={() => setEditDialogOpen(false)}
                    className="h-10 rounded-xl border-violet-500/20 bg-violet-950/40 text-xs font-semibold text-violet-200 hover:bg-violet-900/40 hover:text-white"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="h-10 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-violet-500"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {saveButtonLabel}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-violet-300/70 text-sm">Full Name</Label>
              <p className="text-tx-primary font-medium mt-1">{adminAccount.full_name}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Username</Label>
              <p className="text-tx-primary font-medium mt-1">@{profile.username || "Not set"}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Email</Label>
              <p className="text-tx-primary font-medium mt-1">{adminAccount.email}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Phone Number</Label>
              {profile.phone && BLOCKED_PHONE_PREFIXES.some((prefix) => profile.phone!.startsWith(prefix)) ? (
                <div className="flex items-center gap-2 mt-1 text-cyan-400">
                  <ShieldAlert className="w-4 h-4" />
                  <p className="text-tx-primary font-medium line-through opacity-70">{profile.phone}</p>
                  <span className="text-xs text-cyan-400">(restricted)</span>
                </div>
              ) : (
                <p className="text-tx-primary font-medium mt-1">{profile.phone || "Not set"}</p>
              )}
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Gender</Label>
              <p className="text-tx-primary font-medium mt-1">{profile.gender || "Not set"}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Date of Birth</Label>
              <p className="text-tx-primary font-medium mt-1">
                {profile.date_of_birth ? new Date(profile.date_of_birth).toLocaleDateString() : "Not set"}
              </p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Country</Label>
              <p className="text-tx-primary font-medium mt-1">{profile.country || "Not set"}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">State</Label>
              <p className="text-tx-primary font-medium mt-1">{profile.state || "Not set"}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">City</Label>
              <p className="text-tx-primary font-medium mt-1">{profile.city || "Not set"}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Address</Label>
              <p className="text-tx-primary font-medium mt-1">{profile.address || "Not set"}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Timezone</Label>
              <p className="text-tx-primary font-medium mt-1">{getTimezoneLabel(profile.timezone)}</p>
            </div>
            <div>
              <Label className="text-violet-300/70 text-sm">Language</Label>
              <p className="text-tx-primary font-medium mt-1">{profile.language.toUpperCase()}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
