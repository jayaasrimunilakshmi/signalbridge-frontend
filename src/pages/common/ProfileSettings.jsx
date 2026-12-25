import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  MonitorSmartphone,
  ShieldCheck,
  UserCog,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { authService } from '../../services/authService';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function ProfileSettings() {
  const { user, setUser } = useAuth();
  const { t, setLanguage } = useLanguage();
  const toast = useToast();

  // Account & Volunteer Profile State
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'en');
  const [serviceArea, setServiceArea] = useState(user?.serviceArea || '');
  const [skillsText, setSkillsText] = useState((user?.volunteerSkills || []).join(', '));
  const [availability, setAvailability] = useState(user?.volunteerAvailability || 'offline');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState(null);

  // Active Sessions State
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionMsg, setSessionMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setPreferredLanguage(user.preferredLanguage || 'en');
    setServiceArea(user.serviceArea || '');
    setSkillsText((user.volunteerSkills || []).join(', '));
    setAvailability(user.volunteerAvailability || 'offline');
  }, [user]);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const data = await authService.listSessions();
      setSessions(data?.items || []);
    } catch {
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        preferredLanguage,
        ...(user?.role === 'volunteer'
          ? {
              serviceArea: serviceArea.trim(),
              volunteerAvailability: availability,
              volunteerSkills: skillsText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : {}),
      };
      const res = await authService.updateProfile(payload);
      if (res?.data?.user) {
        setUser(res.data.user);
        setLanguage(res.data.user.preferredLanguage);
      }
      setProfileMsg({ type: 'success', text: 'Profile settings saved successfully.' });
      toast.success('Profile settings saved.');
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Unable to save profile settings.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: 'error', text: t('validation.passwordsMismatch') });
      return;
    }
    setPwdSaving(true);
    try {
      const res = await authService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg({
        type: 'success',
        text: res?.message || 'Password updated successfully.',
      });
      toast.success('Password updated successfully.');
      loadSessions();
    } catch (err) {
      const detailsMsg = err?.response?.data?.details?.[0]?.message;
      setPwdMsg({
        type: 'error',
        text: detailsMsg || err?.response?.data?.message || 'Unable to update password.',
      });
    } finally {
      setPwdSaving(false);
    }
  };

  const handleRevokeOthers = async () => {
    setSessionMsg('');
    try {
      const res = await authService.revokeOtherSessions();
      const msg = res?.message || 'Other sessions signed out.';
      setSessionMsg(msg);
      toast.info(msg);
      loadSessions();
    } catch (err) {
      setSessionMsg(err?.response?.data?.message || 'Unable to sign out other sessions.');
    }
  };

  return (
    <div className="w-full space-y-6">
      <ModuleContextBanner
        photoKey="volunteersSupplies"
        badge="Account & Safety Credentials"
        title="Manage Your Language, Training Skills & Active Device Sessions"
        purpose="Keep your Tamil/English preference, duty service area, safety certifications, and logged-in devices up to date so alerts reach the right person."
        tamilSummary="இது எதற்கு: உங்கள் மொழி, சேவை பகுதி, பயிற்சிச் சான்றுகள் மற்றும் கடவுச்சொல் பாதுகாப்பை நிர்வகிக்க."
      />
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">{t('settings.title')}</h1>
        <p className="mt-1 text-sm text-sb-muted">{t('settings.subtitle')}</p>
      </div>

      {/* Account & Preferences Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
            <UserCog className="h-5 w-5 text-sb-blue" /> {t('settings.accountSection')}
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full bg-sb-navy px-2.5 py-0.5 font-bold uppercase text-white">
              {user?.role}
            </span>
            {user?.isEmailVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified Email
              </span>
            )}
          </div>
        </div>

        {profileMsg && (
          <div
            className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${
              profileMsg.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {profileMsg.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{profileMsg.text}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-sb-muted">{t('auth.fullName')}</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-sb-muted">{t('auth.email')}</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-sb-muted"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-sb-muted">{t('auth.phone')}</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-sb-muted">
              {t('auth.preferredLanguage')}
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
            >
              <option value="en">{t('common.english')}</option>
              <option value="ta">{t('common.tamil')}</option>
            </select>
          </div>
        </div>

        {user?.role === 'volunteer' && (
          <div className="border-t border-slate-100 pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-sb-navy">{t('settings.volunteerSection')}</h3>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-sb-blue">
                Verification: {user.volunteerStatus}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-sb-muted">
                  {t('auth.serviceArea')}
                </label>
                <input
                  type="text"
                  value={serviceArea}
                  onChange={(e) => setServiceArea(e.target.value)}
                  placeholder="e.g., Velachery / Tambaram"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-sb-muted">
                  {t('volunteer.availability')}
                </label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="available">Available</option>
                  <option value="busy">Busy</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-sb-muted">
                Skills (comma separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="First Aid, Water Distribution, Boat Rescue"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={profileSaving}
          className="rounded-xl bg-sb-blue px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600 disabled:opacity-60"
        >
          {profileSaving ? t('common.loading') : t('settings.saveProfile')}
        </button>
      </form>

      {/* Change Password & Active Sessions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
            <KeyRound className="h-5 w-5 text-sb-amber" /> {t('settings.securitySection')}
          </h2>

          {pwdMsg && (
            <div
              className={`rounded-xl border p-3 text-xs ${
                pwdMsg.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {pwdMsg.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-sb-muted">
              {t('settings.currentPassword')}
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-sb-muted">
              {t('settings.newPassword')}
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-sb-muted">
              {t('settings.confirmNewPassword')}
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={pwdSaving}
            className="w-full rounded-xl bg-sb-navy px-4 py-2.5 text-sm font-bold text-white transition hover:bg-sb-midnight disabled:opacity-60"
          >
            {pwdSaving ? t('common.loading') : t('settings.changePassword')}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card flex flex-col justify-between space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
                <MonitorSmartphone className="h-5 w-5 text-sb-blue" /> {t('settings.sessionsSection')}
              </h2>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={handleRevokeOthers}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  {t('settings.revokeOthers')}
                </button>
              )}
            </div>

            {sessionMsg && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                {sessionMsg}
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {sessionsLoading ? (
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              ) : sessions.length === 0 ? (
                <p className="text-xs text-sb-muted">No active server sessions found.</p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-xl border p-3 text-xs ${
                      s.isCurrent
                        ? 'border-blue-200 bg-blue-50/60'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-sb-navy">{s.userAgent}</span>
                      {s.isCurrent && (
                        <span className="shrink-0 rounded-full bg-sb-blue px-2 py-0.5 text-[10px] font-bold text-white">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sb-muted">
                      Signed in: {new Date(s.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <p className="text-[11px] text-sb-muted">
            Sessions use server-tracked HttpOnly cookies. Changing your password or signing out
            other devices immediately revokes those sessions.
          </p>
        </div>
      </div>
    </div>
  );
}
