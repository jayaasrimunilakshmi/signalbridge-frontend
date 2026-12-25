import React from 'react';
import { ExternalLink, Info } from 'lucide-react';
import floodCycloneImg from '../../assets/images/photos/flood-cyclone-aerial.webp';
import floodRoadwayImg from '../../assets/images/photos/flood-roadway-aerial.webp';
import volunteersSuppliesImg from '../../assets/images/photos/volunteers-supplies.webp';
import reliefAirliftImg from '../../assets/images/photos/relief-airlift.webp';
import floodSandbagsImg from '../../assets/images/photos/flood-sandbags.webp';
import rescueBoatImg from '../../assets/images/photos/water-rescue-boat.webp';
import ambulanceStagingImg from '../../assets/images/photos/ambulance-staging.webp';
import policeUnitImg from '../../assets/images/photos/police-disaster-unit.webp';
import controlRoomImg from '../../assets/images/photos/control-room-eoc.webp';

const DOCUMENTARY_PHOTOS = [
  {
    src: floodCycloneImg,
    alt: 'Aerial view of flooded coastal neighborhood in Andhra Pradesh with a rescue boat approaching building rooftops',
    category: 'Flood Impact & Boat Access',
    caption: 'Flooded residential wards after Cyclone Nilam where rooftops become pickup points.',
    creditTitle: 'Aerial View of Flood Conditions in Andhra Pradesh after landfall by Cyclone Nilam',
    author: 'Indian Navy',
    license: 'GODL-India',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Aerial_View_of_Flood_Conditions_in_Andhra_Pradesh_after_landfall_by_Cyclone_Nilam.jpg',
  },
  {
    src: floodRoadwayImg,
    alt: 'Aerial photograph of an asphalt roadway submerged beneath wide brown floodwaters',
    category: 'Broken Road Links',
    caption: 'Submerged arterial roads isolate zones and cut off physical courier routes.',
    creditTitle: 'FEMA - 31828 - Aerial of roadway going into flood water',
    author: 'Patricia Brach / FEMA',
    license: 'Public Domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:FEMA_-_31828_-_Aerial_of_roadway_going_into_flood_water.jpg',
  },
  {
    src: volunteersSuppliesImg,
    alt: 'Volunteers carrying blue plastic supply crates while unloading a flood relief trailer',
    category: 'Volunteer Logistics',
    caption: 'Community volunteers sorting and staging emergency supply crates from transport trailers.',
    creditTitle: 'Flood Relief Volunteer Event Caption (9173522)',
    author: 'Airman 1st Class James Salellas (U.S. Air Force)',
    license: 'Public Domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Flood_Relief_Volunteer_Event_Caption_(9173522).jpg',
  },
  {
    src: reliefAirliftImg,
    alt: 'Relief workers transferring white supply sacks from an Indian Air Force helicopter onto a waiting trailer',
    category: 'Relief Distribution',
    caption: 'Coordinated food and ration distribution during regional flood response operations.',
    creditTitle:
      'The relief supplies material for Bihar flood affected areas being unloaded from IAF helicopter at Purnia Airport in Bihar (1)',
    author: 'Ministry of Defence (India)',
    license: 'GODL-India',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:The_relief_supplies_material_for_Bihar_flood_affected_areas_being_unloaded_from_IAF_helicopter_at_Purnia_Airport_in_Bihar_(1).jpg',
  },
  {
    src: floodSandbagsImg,
    alt: 'Stacked woven burlap sandbags forming a protective flood barrier alongside a road gate',
    category: 'Flood Defense',
    caption: 'Sandbag barriers deployed along vulnerable road edges to contain rising water.',
    creditTitle: 'Hessian sandbags as flood protection',
    author: 'Steven Pavlov',
    license: 'CC BY-SA 4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Hessian_sandbags_as_flood_protection.jpg',
  },
  {
    src: rescueBoatImg,
    alt: 'Water rescue crew in safety vests navigating a flooded roadway by inflatable boat',
    category: 'Swift-Water Rescue',
    caption: 'Trained flood-rescue crews navigating inundated neighborhoods where specialized certification is mandatory.',
    creditTitle: 'FEMA - 32076 - A water rescue team in a boat searching for people in Oklahoma',
    author: 'Marvin Nauman / FEMA',
    license: 'Public Domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:FEMA_-_32076_-_A_water_rescue_team_in_a_boat_searching_for_people_in_Oklahoma.jpg',
  },
  {
    src: ambulanceStagingImg,
    alt: 'Staged emergency ambulances lined up ready for storm medical evacuation dispatch',
    category: 'Ambulance / EMS',
    caption: 'Emergency medical staging for critical patient extraction and hospital routing.',
    creditTitle: 'FEMA - 31663 - Ambulances staged in Texas for Hurricane Dean',
    author: 'Don Jacks / FEMA',
    license: 'Public Domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:FEMA_-_31663_-_Ambulances_staged_in_Texas_for_Hurricane_Dean.jpg',
  },
  {
    src: policeUnitImg,
    alt: 'Police patrol unit stationed beside a mobile disaster recovery operations tent',
    category: 'Police & Public Safety',
    caption: 'Law enforcement coordination at mobile disaster relief hubs for corridor safety and perimeter control.',
    creditTitle: 'FEMA - 43567 - FPS car at Mobile Disaster Recovery Center',
    author: 'Michael Rieger / FEMA',
    license: 'Public Domain',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:FEMA_-_43567_-_FPS_car_at_Mobile_Disaster_Recovery_Center.jpg',
  },
  {
    src: controlRoomImg,
    alt: 'Emergency operations center workstation desk equipped with radio transceivers and coastal hazard maps',
    category: 'Control Center / EOC',
    caption: 'Multi-agency emergency communications room coordinating incoming requests, responders, and escalation timers.',
    creditTitle: 'Emergency Operations Center Tour (26033302505)',
    author: 'Seattle City Council',
    license: 'CC0 1.0 (Public Domain)',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Emergency_Operations_Center_Tour_(26033302505).jpg',
  },
];

export default function DocumentaryMediaCredits() {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-wider text-sb-blue">
            Real-World Context (Reference Documentary Photography)
          </span>
          <h2 className="mt-1 text-3xl font-extrabold text-sb-navy">
            Why Offline Coordination Matters During Floods & Relief Operations
          </h2>
        </div>

        <div className="inline-flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-950 max-w-md">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sb-blue" />
          <span>
            <strong>Disclosure:</strong> These are freely licensed documentary photos from Wikimedia Commons illustrating real flood & relief conditions—not SignalBridge field deployment photos.
          </span>
        </div>
      </div>

      {/* Photo Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {DOCUMENTARY_PHOTOS.slice(0, 3).map((item) => (
          <figure
            key={item.creditTitle}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="p-4">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-sb-navy">
                {item.category}
              </span>
              <p className="mt-2 text-xs leading-relaxed text-sb-muted">{item.caption}</p>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {DOCUMENTARY_PHOTOS.slice(3).map((item) => (
          <figure
            key={item.creditTitle}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="p-4">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-sb-navy">
                {item.category}
              </span>
              <p className="mt-2 text-xs leading-relaxed text-sb-muted">{item.caption}</p>
            </figcaption>
          </figure>
        ))}
      </div>

      {/* Credits & License Attribution Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h3 className="text-sm font-bold text-sb-navy">Photo Credits & Open Licenses</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-sb-muted">
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Author / Agency</th>
                <th className="py-2 pr-4">License</th>
                <th className="py-2">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DOCUMENTARY_PHOTOS.map((item) => (
                <tr key={item.sourceUrl}>
                  <td className="py-2.5 pr-4 font-medium text-sb-navy">{item.creditTitle}</td>
                  <td className="py-2.5 pr-4 text-sb-muted">{item.author}</td>
                  <td className="py-2.5 pr-4">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-sb-navy">
                      {item.license}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-sb-blue hover:underline"
                    >
                      Wikimedia Commons <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
