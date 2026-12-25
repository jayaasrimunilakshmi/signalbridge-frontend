import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Package, X } from 'lucide-react';
import { resourceService } from '../../services/resourceService';
import { resourceFormSchema } from '../../validations/schemas';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

export default function ResourceManagement() {
  const { t } = useLanguage();
  const toast = useToast();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resourceFormSchema),
    defaultValues: { category: 'water', unit: 'liters', availabilityStatus: 'available' },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await resourceService.listAll({ limit: 50 });
      setResources(data?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load resources.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleVerify = async (resourceId, verificationStatus) => {
    setError('');
    try {
      await resourceService.verify(resourceId, verificationStatus);
      toast.success(`Resource listing ${verificationStatus}.`);
      load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to update resource verification.';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleCreate = async (values) => {
    setError('');
    try {
      await resourceService.create(values);
      reset();
      toast.success('Coordinator resource published.');
      load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to create resource.';
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="reliefAirlift"
        badge="Relief Inventory Approval"
        title="Approve Volunteer Stock & Publish Official Supplies"
        purpose="Review community-contributed food, drinking water, shelters, and medical kits—and publish coordinator-managed relief supplies to the public catalog."
        tamilSummary="இது எதற்கு: குடிநீர், உணவு, மருந்து மற்றும் தங்குமிடப் பொருட்களின் அளவைச் சரிபார்த்துப் பொதுமக்களுக்கு வெளியிட."
      />
      <h1 className="text-2xl font-extrabold text-sb-navy">Resource Management & Approval</h1>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit(handleCreate)}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-3"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
          <Package className="h-4 w-4 text-sb-blue" /> Publish Coordinator-Verified Resource
        </h2>
        <div className="grid gap-3 sm:grid-cols-5">
          <select {...register('category')} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
            <option value="food">Food</option>
            <option value="water">Water</option>
            <option value="shelter">Shelter</option>
            <option value="medical">Medical</option>
            <option value="other">Other</option>
          </select>
          <input
            {...register('title')}
            placeholder="Title (e.g. Drinking Water)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="number"
            {...register('quantity')}
            placeholder="Qty"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            {...register('unit')}
            placeholder="Unit (liters)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            {...register('approximateLocation')}
            placeholder="Location"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <button type="submit" className="rounded-xl bg-sb-blue px-4 py-2 text-xs font-bold text-white">
          Add & Publish Resource
        </button>
        {(errors.title || errors.quantity || errors.unit || errors.approximateLocation) && (
          <p className="text-xs text-rose-600">
            {errors.title?.message ||
              errors.quantity?.message ||
              errors.unit?.message ||
              errors.approximateLocation?.message}
          </p>
        )}
      </form>

      {loading ? (
        <CardListSkeleton count={4} columns={2} />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No resource listings yet"
          description="Add a coordinator resource above or await volunteer supply submissions."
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
              <p className="mt-1 text-xs text-sb-muted">
                {res.approximateLocation} • Provider: {res.providerId?.name || 'Coordinator'}
              </p>

              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => handleVerify(res.resourceId, 'approved')}
                  className="inline-flex items-center gap-1 rounded-lg bg-sb-success px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify(res.resourceId, 'rejected')}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
