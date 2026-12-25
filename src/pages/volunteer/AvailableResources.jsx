import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Package, PackagePlus } from 'lucide-react';
import { resourceFormSchema } from '../../validations/schemas';
import { resourceService } from '../../services/resourceService';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function AvailableResources() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const toast = useToast();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resourceFormSchema),
    defaultValues: {
      category: 'food',
      unit: 'packs',
      availabilityStatus: 'available',
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await resourceService.listAll({ limit: 50 });
      setResources(data?.items || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onSubmit = async (values) => {
    setError('');
    setMessage('');
    try {
      await resourceService.create(values);
      const okMsg = 'Resource submitted! It will become publicly visible once approved by a coordinator.';
      setMessage(okMsg);
      toast.success(okMsg);
      reset();
      load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to register resource.';
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="reliefAirlift"
        badge="Supply Contribution"
        title="Register Relief Water, Food, Medicine & Shelter Stock"
        purpose="Verified responders can log relief supplies available for distribution; once approved by a coordinator, citizens and dispatchers see stock counts in real time."
        tamilSummary="இது எதற்கு: நீங்கள் அல்லது உங்கள் குழு வழங்கக்கூடிய உணவு, குடிநீர், மருந்து மற்றும் தங்குமிட விவரங்களைப் பதிவு செய்ய."
      />
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">Resources & Supply Registration</h1>
        <p className="text-sm text-sb-muted">
          View verified community supplies and submit new availability listings (verified volunteers only).
        </p>
      </div>

      {user?.volunteerStatus === 'verified' ? (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
            <PackagePlus className="h-5 w-5 text-sb-blue" /> {t('volunteer.registerResource')}
          </h2>

          {message && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              {message}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-sb-muted">Category</label>
              <select
                {...register('category')}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="food">Food</option>
                <option value="water">Drinking Water</option>
                <option value="shelter">Shelter</option>
                <option value="medical">Medical Supplies</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-sb-muted">Resource Title</label>
              <input
                type="text"
                {...register('title')}
                placeholder="Bottled Water Cases"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-sb-muted">Approximate Location</label>
              <input
                type="text"
                {...register('approximateLocation')}
                placeholder="Community Hall, Ward 7"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              {errors.approximateLocation && (
                <p className="mt-1 text-xs text-rose-600">{errors.approximateLocation.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-sb-muted">Quantity</label>
              <input
                type="number"
                {...register('quantity')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-sb-muted">Unit</label>
              <input
                type="text"
                {...register('unit')}
                placeholder="liters / packs / beds"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-sb-muted">Availability</label>
              <select
                {...register('availabilityStatus')}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="available">Available</option>
                <option value="limited">Limited</option>
                <option value="depleted">Depleted</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-sb-blue px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-600"
          >
            Submit Resource Listing
          </button>
        </form>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          Only coordinator-verified volunteers can register new resource listings.
        </div>
      )}

      {loading ? (
        <CardListSkeleton count={4} columns={2} />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No resource listings yet"
          description="Submitted shelter, water, food, and medical stock will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {resources.map((res) => (
            <div key={res.resourceId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-sb-navy">
                  {t(`categories.${res.category}`)}
                </span>
                <div className="flex gap-1.5">
                  <StatusBadge value={res.availabilityStatus} />
                  <StatusBadge value={res.verificationStatus} />
                </div>
              </div>
              <h3 className="mt-2 text-base font-bold text-sb-navy">{res.title}</h3>
              <p className="text-sm font-semibold text-sb-blue">
                {res.quantity} {res.unit}
              </p>
              <p className="mt-1 text-xs text-sb-muted">{res.approximateLocation}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
