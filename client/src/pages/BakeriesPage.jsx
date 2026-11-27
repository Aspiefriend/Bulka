import { useState, useEffect, useRef } from 'react';
import { YMaps, Map, Placemark } from '@mr-igorinni/react-yandex-maps-fork';
import { api } from '../api/client';
import { MapPin, Phone, Clock } from 'lucide-react';
import './BakeriesPage.css';

const YMAPS_APIKEY = import.meta.env.VITE_YMAPS_APIKEY;

function BakeriesPage() {
  const [bakeries, setBakeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeBakeryId, setActiveBakeryId] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const mapRef = useRef(null);

  const defaultState = {
    center: [55.030199, 82.92043],
    zoom: 11,
  };

  useEffect(() => {
    api
      .get('/bakeries')
      .then((res) => setBakeries(res))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  function handleCardClick(bakery) {
    setActiveBakeryId(bakery.bakeryId);

    if (mapRef.current && bakery.latitude && bakery.longitude) {
      mapRef.current.setCenter([bakery.latitude, bakery.longitude], 15);
    }
  }

  function handlePlacemarkClick(bakery) {
    setActiveBakeryId(bakery.bakeryId);
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-10 py-5">
        <h1 className="text-3xl font-bold tracking-tight m-0">Наши пекарни</h1>
        <div className="h-87.5 rounded-3xl bg-gray-200 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="bg-surface border border-border rounded-lg overflow-hidden"
            >
              <div className="h-45 bg-gray-200 animate-pulse" />
              <div className="p-6 flex flex-col gap-3">
                <div className="h-5 bg-gray-200 animate-pulse rounded w-1/2" />
                <div className="h-4 bg-gray-200 animate-pulse rounded w-3/4" />
                <div className="h-4 bg-gray-200 animate-pulse rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <title>Пекарни - Булка</title>
      <div className="flex flex-col gap-10 py-5">
        <h1 className="text-3xl font-bold tracking-tight m-0">Наши пекарни</h1>

        <div className="h-87.5 rounded-3xl overflow-hidden border border-border shadow-sm relative bg-gray-100 flex items-center justify-center">
          {!showMap ? (
            <button
              onClick={() => setShowMap(true)}
              className="btn btn-primary btn-lg"
            >
              Показать карту
            </button>
          ) : (
            <YMaps query={{ apikey: YMAPS_APIKEY }}>
              <Map
                defaultState={defaultState}
                width="100%"
                height="100%"
                instanceRef={mapRef}
              >
                {bakeries.map(
                  (bakery) =>
                    bakery.latitude &&
                    bakery.longitude && (
                      <Placemark
                        key={bakery.bakeryId}
                        geometry={[bakery.latitude, bakery.longitude]}
                        properties={{
                          hintContent: bakery.name,
                          balloonContent: `
                        <div style="font-family: sans-serif; padding: 4px;">
                          <strong style="font-size: 14px;">${bakery.name}</strong><br/>
                          <span style="color: #666; font-size: 12px;">${bakery.address}</span>
                        </div>
                      `,
                        }}
                        modules={[
                          'geoObject.addon.balloon',
                          'geoObject.addon.hint',
                        ]}
                        onClick={() => handlePlacemarkClick(bakery)}
                      />
                    )
                )}
              </Map>
            </YMaps>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bakeries.map((bakery) => (
            <div
              key={bakery.bakeryId}
              id={`bakery-${bakery.bakeryId}`}
              className={`bakery-card ${activeBakeryId === bakery.bakeryId ? 'bakery-card--active' : ''}`}
              onClick={() => handleCardClick(bakery)}
            >
              {bakery.photo && (
                <img
                  src={bakery.photo}
                  alt={bakery.name}
                  loading="lazy"
                  width="400"
                  height="180"
                  className="w-full h-45 object-cover border-b border-border"
                />
              )}

              <div className="p-6 flex flex-col flex-1">
                <h3 className="text-xl font-bold m-0 mb-4 text-text">
                  {bakery.name}
                </h3>
                <div className="flex flex-col gap-3 mb-6 flex-1">
                  <div className="flex items-start gap-3 text-[15px] text-text-muted leading-relaxed">
                    <MapPin
                      size={16}
                      className="shrink-0 mt-0.5 text-primary"
                    />
                    <span>{bakery.address}</span>
                  </div>
                  {bakery.phone && (
                    <div className="flex items-start gap-3 text-[15px] text-text-muted leading-relaxed">
                      <Phone
                        size={16}
                        className="shrink-0 mt-0.5 text-primary"
                      />
                      <span>{bakery.phone}</span>
                    </div>
                  )}
                  {bakery.work_hours && (
                    <div className="flex items-start gap-3 text-[15px] text-text-muted leading-relaxed">
                      <Clock
                        size={16}
                        className="shrink-0 mt-0.5 text-primary"
                      />
                      <span>{bakery.work_hours}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default BakeriesPage;
