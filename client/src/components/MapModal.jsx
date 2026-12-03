import { useEffect, useRef, useState } from 'react';
import { YMaps, Map, Placemark } from '@mr-igorinni/react-yandex-maps-fork';
import { X, Search } from 'lucide-react';
import './MapModal.css';

const YMAPS_APIKEY = import.meta.env.VITE_YMAPS_APIKEY;

const DEFAULT_CENTER = [55.030199, 82.92043];
const DEFAULT_ZOOM = 12;
const CITY_BOUNDS = {
  minLat: 54.75,
  maxLat: 55.22,
  minLng: 82.62,
  maxLng: 83.25,
};

function isPointInCity(coords) {
  const [lat, lng] = coords;
  return (
    lat >= CITY_BOUNDS.minLat &&
    lat <= CITY_BOUNDS.maxLat &&
    lng >= CITY_BOUNDS.minLng &&
    lng <= CITY_BOUNDS.maxLng
  );
}

const DELIVERY_BOUNDS = [
  [CITY_BOUNDS.minLat, CITY_BOUNDS.minLng],
  [CITY_BOUNDS.maxLat, CITY_BOUNDS.maxLng],
];

function MapModal({
  isOpen,
  mode: initialMode = 'pickup',
  bakeries = [],
  initialAddress = '',
  onClose,
  onConfirm,
}) {
  const [mode, setMode] = useState(initialMode);
  const [selectedCoords, setSelectedCoords] = useState(null);
  const [addressText, setAddressText] = useState(initialAddress);
  const [isSearching, setIsSearching] = useState(false);
  const [isReverseSearching, setIsReverseSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const mapRef = useRef(null);
  const clickTimerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setAddressText(initialAddress);
    setSelectedCoords(null);
    setSearchError('');
    setConfirmError('');
  }, [isOpen, initialMode, initialAddress]);

  useEffect(() => {
    if (!isOpen) {
      if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
      setIsReverseSearching(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  async function geocodeRequest(geocodeString) {
    const url = new URL('https://geocode-maps.yandex.ru/v1/');
    url.searchParams.set('apikey', import.meta.env.VITE_YMAPS_APIKEY);
    url.searchParams.set('geocode', geocodeString);
    url.searchParams.set('format', 'json');
    url.searchParams.set('results', '1');
    url.searchParams.set('lang', 'ru_RU');

    if (isNaN(parseFloat(geocodeString))) {
      url.searchParams.set('bbox', '82.0,54.5~84.0,56.0');
      url.searchParams.set('rspn', '1');
    }

    const response = await fetch(url);
    if (!response.ok) {
      const errText = await response.text();
      console.error('Geocoder Error:', response.status, errText);
      throw new Error(`Geocoder HTTP ${response.status}`);
    }

    const data = await response.json();

    let feature = data.features?.[0];

    if (!feature && data.response?.GeoObjectCollection?.featureMember?.[0]) {
      const geoObject =
        data.response.GeoObjectCollection.featureMember[0].GeoObject;
      const [lon, lat] = geoObject.Point.pos.split(' ').map(Number);
      return {
        coords: [lat, lon],
        address: geoObject.metaDataProperty.GeocoderMetaData.text,
      };
    }

    if (!feature) return null;
    const [lon, lat] = feature.geometry.coordinates;
    const address = feature.properties?.GeocoderMetaData?.text || '';

    return { coords: [lat, lon], address };
  }
  async function handleSearchAddress() {
    if (isSearching) return;

    const query = addressText.trim();
    setSearchError('');
    setConfirmError('');

    if (!query) {
      setSearchError('Введите адрес, чтобы найти его на карте.');
      return;
    }

    setIsSearching(true);
    try {
      const result = await geocodeRequest(query);
      if (!result) {
        setSearchError('Адрес не найден. Уточните запрос.');
        return;
      }
      if (!isPointInCity(result.coords)) {
        setSearchError('Мы доставляем только по Новосибирску. Уточните адрес.');
        if (mapRef.current) {
          mapRef.current.setCenter(DEFAULT_CENTER, DEFAULT_ZOOM, {
            duration: 300,
          });
        }
        return;
      }
      setSelectedCoords(result.coords);
      setAddressText(result.address || query);
      if (mapRef.current) {
        mapRef.current.setCenter(result.coords, 16);
      }
    } catch (err) {
      console.error('[MapModal] geocode error:', err);
      setSearchError('Не удалось найти адрес. Попробуйте ещё раз.');
    } finally {
      setIsSearching(false);
    }
  }

  function handleMapClick(e) {
    if (mode !== 'delivery') return;
    const coords = e.get('coords');
    setSelectedCoords(coords);
    setConfirmError('');
    setSearchError('');

    if (clickTimerRef.current) clearTimeout(clickTimerRef.current);

    clickTimerRef.current = setTimeout(async () => {
      setIsReverseSearching(true);
      try {
        const geocodeStr = `${coords[1]},${coords[0]}`;
        const result = await geocodeRequest(geocodeStr);
        if (result?.address) setAddressText(result.address);
      } catch (err) {
        console.error('[MapModal] reverse geocode error:', err);
        setSearchError(
          'Не удалось определить адрес по клику. Введите его вручную.'
        );
      } finally {
        setIsReverseSearching(false);
      }
    }, 500);
  }

  function handleBakeryClick(bakery) {
    onConfirm?.({
      bakeryId: bakery.bakeryId,
      address: bakery.address,
    });
    onClose();
  }

  function handleDeliveryConfirm() {
    setConfirmError('');
    if (!selectedCoords) {
      setConfirmError('Выберите точку на карте или найдите адрес.');
      return;
    }
    if (!addressText.trim()) {
      setConfirmError('Введите адрес доставки.');
      return;
    }
    onConfirm?.({
      address: addressText.trim(),
    });
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-900 p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-surface rounded-3xl shadow-2xl w-full max-w-225 h-150 max-h-full flex flex-col gap-4 py-5 overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-center justify-between px-6 shrink-0">
          <h2 className="text-xl font-semibold m-0 text-text">
            {mode === 'pickup' ? 'Выберите пекарню' : 'Укажите адрес доставки'}
          </h2>
          <button
            type="button"
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-transparent text-text-muted transition-colors hover:bg-bg hover:text-text shrink-0"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <X size={20} />
          </button>
        </header>
        <div className="flex gap-1 px-6 border-b border-border shrink-0">
          {mode === 'pickup' ? (
            <button
              type="button"
              className="px-4.5 py-2.5 bg-transparent border-none border-b-2 -mb-px text-[15px] font-medium cursor-pointer transition-colors text-primary border-primary"
            >
              Самовывоз
            </button>
          ) : (
            <button
              type="button"
              className="px-4.5 py-2.5 bg-transparent border-none border-b-2 -mb-px text-[15px] font-medium cursor-pointer transition-colors text-primary border-primary"
            >
              Доставка
            </button>
          )}
        </div>

        {mode === 'delivery' && (
          <div className="px-6 shrink-0">
            <div className="flex gap-2 items-stretch">
              <input
                type="text"
                className={` address-input input flex-1 ${searchError ? 'border-[#c0392b]' : ''}`}
                placeholder="Введите адрес (например: Ленина 5)"
                value={addressText}
                onChange={(e) => {
                  setAddressText(e.target.value);
                  if (searchError) setSearchError('');
                }}
                aria-invalid={Boolean(searchError)}
              />
              <button
                type="button"
                className="btn btn-md btn-primary btn-search w-11 h-11"
                onClick={handleSearchAddress}
                disabled={isSearching}
                aria-label="Найти адрес"
              >
                <Search size={20} />
              </button>
            </div>
            {isReverseSearching && !searchError && (
              <p className="mt-2 text-[13px] text-text-muted leading-snug">
                Определяем адрес...
              </p>
            )}
            {searchError && (
              <p
                className="mt-2 text-[13px] text-[#c0392b] leading-snug"
                role="alert"
              >
                {searchError}
              </p>
            )}
          </div>
        )}

        <div className="flex-1 min-h-0 relative overflow-hidden mx-6 rounded-lg border border-border">
          <YMaps query={{ apikey: YMAPS_APIKEY }}>
            <Map
              defaultState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }}
              width="100%"
              height="100%"
              instanceRef={mapRef}
              onClick={handleMapClick}
              options={{
                restrictMapArea:
                  mode === 'delivery' ? DELIVERY_BOUNDS : undefined,
              }}
            >
              {mode === 'pickup' &&
                bakeries.map((b) =>
                  b.latitude && b.longitude ? (
                    <Placemark
                      key={b.id_bakery}
                      geometry={[b.latitude, b.longitude]}
                      properties={{
                        hintContent: b.name,
                        balloonContent: `<strong>${b.name}</strong><br/>${b.address}`,
                      }}
                      options={{ preset: 'islands#greenIcon' }}
                      onClick={() => handleBakeryClick(b)}
                    />
                  ) : null
                )}

              {mode === 'delivery' && selectedCoords && (
                <Placemark
                  geometry={selectedCoords}
                  options={{ preset: 'islands#redIcon' }}
                />
              )}
            </Map>
          </YMaps>
        </div>

        <footer className="px-6 shrink-0">
          {confirmError && (
            <p className="error-text mb-3" role="alert">
              {confirmError}
            </p>
          )}
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              className="btn btn-md btn-outline"
              onClick={onClose}
            >
              Отмена
            </button>
            {mode === 'delivery' && (
              <button
                type="button"
                className="btn btn-md btn-primary"
                onClick={handleDeliveryConfirm}
              >
                Подтвердить адрес
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

export default MapModal;
