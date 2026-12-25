import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, MapPin, Package, Users } from 'lucide-react';
import { resourceService } from '../../services/resourceService';
import { cachePublicResources, getCachedResources } from '../../offline/requestQueue';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useLanguage } from '../../contexts/LanguageContext';

export default function Resources() {
  const { t } = useLanguage();
  const [resources, setResources] = useState([]);
  const [volunteerSummary, setVolunteerSummary] = useState(null);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [usingCache, setUsingCache] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [resData, volData] = await Promise.all([
          resourceService.listPublic({ ...(category ? { category } : {}), limit: 50 }),
          resourceService.getPublicVolunteerSummary(),
        ]);
        if (!active) return;
        const items = resData?.data?.items || [];
        setResources(items);
        setVolunteerSummary(volData);
        setUsingCache(false);
        if (!category) {
          cachePublicResources(items).catch(() => {});
        }
      } catch {
        const cached = await getCachedResources().catch(() => []);
        if (!active) return;
        const filtered = category ? cached.filter((c) => c.category === category) : cached;
        setResources(filtered);
        setUsingCache(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [category]);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-[#040B18] p-8 text-white shadow-glass">
        <div>
          <span className="inline-block rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sb-sky">
            LIVE INVENTORY & VOLUNTEER CAPACITY
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Resource Availability</h1>
          <p className="mt-2 text-sm text-slate-300">
            Verified community food, drinking water, shelter, medical supplies, and active volunteer capacity.
          </p>
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-white/20 bg-sb-navy px-3.5 py-2.5 text-sm font-medium text-white"
          aria-label="Filter resources by category"
        >
          <option value="">All Categories</option>
          <option value="food">{t('categories.food')}</option>
          <option value="water">{t('categories.water')}</option>
          <option value="shelter">{t('categories.shelter')}</option>
          <option value="medical">{t('categories.medical')}</option>
          <option value="other">{t('categories.other')}</option>
        </select>
      </div>

      {/* Verification Disclaimer */}
      <div className="mt-6">
        <ModuleContextBanner
          photoKey="reliefAirlift"
          badge="Verified Relief Supplies"
          title="Find Drinking Water, Food, Medical Kits & Safe Shelters"
          purpose="See real-time stock quantities contributed by volunteers and verified by coordinators before traveling to a distribution point."
          tamilSummary="இது எதற்கு: அருகிலுள்ள முகாம்கள் மற்றும் நிவாரண மையங்களில் குடிநீர், உணவு, மருந்து இருப்பதைத் தெரிந்துகொள்ள."
          highlights={['Coordinator Verified Stock', 'Available Offline Snapshot', 'Filter by Need Category']}
        />
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-sb-amber" />
        <div>
          <strong>Verification Notice:</strong> Resource quantities and availability are user-reported
          by volunteers and verified by coordinators. Supply levels may change rapidly during active
          emergencies.
          {usingCache && ' (Showing locally cached snapshot while offline.)'}
        </div>
      </div>

      {/* Volunteer Availability Banner */}
      {volunteerSummary && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-sb-blue">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-sb-muted">Verified Volunteers</p>
              <p className="text-2xl font-extrabold text-sb-navy">
                {volunteerSummary.verifiedVolunteers}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-sb-success">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-sb-muted">Currently Available</p>
              <p className="text-2xl font-extrabold text-sb-success">
                {volunteerSummary.currentlyAvailableVolunteers}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Resource List */}
      <div className="mt-8">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : resources.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No verified resources listed yet"
            description="Verified volunteers can register food, water, shelter, and medical supplies, which appear here once approved by a coordinator."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {resources.map((item) => (
              <div
                key={item.resourceId}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-sb-navy">
                      {t(`categories.${item.category}`, item.category)}
                    </span>
                    <StatusBadge value={item.availabilityStatus} />
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-sb-navy">{item.title}</h2>
                  <p className="mt-1 text-sm font-semibold text-sb-blue">
                    {item.quantity} {item.unit}
                  </p>
                  {item.description && (
                    <p className="mt-2 text-sm text-sb-muted">{item.description}</p>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-sb-muted">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-sb-blue" />
                    <span>{item.approximateLocation}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      Updated {new Date(item.updatedAt || item.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
