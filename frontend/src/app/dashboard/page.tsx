// frontend/src/app/dashboard/page.tsx
'use client';
import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Cookies from 'js-cookie';
import {
  RefreshCw, LogOut, MapPin, Clock, ChevronDown, ChevronUp, Navigation,
} from 'lucide-react';

const MapComponent = dynamic(() => import('@/components/MapComponent'), { ssr: false });

interface LocationData {
  id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [location, setLocation] = useState<LocationData | null>(null);
  const [history, setHistory] = useState<LocationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [selectedHistory, setSelectedHistory] = useState<LocationData | null>(null);

  const user = (() => {
    try { return JSON.parse(Cookies.get('user') || '{}'); }
    catch { return {}; }
  })();

  const fetchLocation = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await api.get(`/location/${user.id}`);
      setLocation(res.data);
      setLastRefresh(new Date());
    } catch {
      console.error('Gagal ambil lokasi');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const fetchHistory = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await api.get(`/location/${user.id}/history`);
      setHistory(res.data);
    } catch {
      console.error('Gagal ambil history');
    }
  }, [user?.id]);

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) { router.push('/login'); return; }

    fetchLocation();
    fetchHistory();

    const interval = setInterval(() => {
      fetchLocation();
      fetchHistory();
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    Cookies.remove('token');
    Cookies.remove('user');
    router.push('/login');
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchLocation();
    fetchHistory();
  };

  // Lokasi yang ditampilkan di map (bisa dari history yang dipilih atau lokasi terbaru)
  const displayedLocation = selectedHistory || location;

  const formatTime = (dateStr: string) =>
    new Date(dateStr).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-emerald-700 text-white px-6 py-4 flex items-center justify-between shadow">
        <div>
          <h1 className="text-xl font-bold">Family Link</h1>
          <p className="text-emerald-200 text-sm">Halo, {user?.name || 'Keluarga'}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 bg-emerald-800 hover:bg-emerald-900 px-3 py-2 rounded-lg text-sm transition"
        >
          <LogOut className="w-4 h-4" /> Keluar
        </button>
      </header>

      <main className="p-4 max-w-5xl mx-auto space-y-4">

        {/* Info Card Lokasi Terbaru */}
        <div className="bg-white rounded-2xl shadow p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-full ${location ? 'bg-emerald-100' : 'bg-gray-100'}`}>
                <MapPin className={`w-6 h-6 ${location ? 'text-emerald-600' : 'text-gray-400'}`} />
              </div>
              <div>
                <p className="font-semibold text-gray-700">Lokasi Terkini Jamaah</p>
                {location ? (
                  <>
                    <p className="text-xs text-gray-500">
                      Lat: {location.latitude.toFixed(6)}, Lng: {location.longitude.toFixed(6)}
                    </p>
                    <p className="text-xs text-gray-400">
                      Dikirim: {formatTime(location.createdAt)}
                    </p>
                    {location.accuracy && (
                      <p className="text-xs text-gray-400">Akurasi: ±{Math.round(location.accuracy)}m</p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-gray-400">Belum ada data lokasi</p>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <button
                onClick={handleRefresh}
                className="flex items-center gap-1 text-emerald-600 hover:text-emerald-800 text-sm"
              >
                <RefreshCw className="w-4 h-4" /> Refresh
              </button>
              {selectedHistory && (
                <button
                  onClick={() => setSelectedHistory(null)}
                  className="text-xs text-blue-500 hover:underline flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3" /> Kembali ke terkini
                </button>
              )}
            </div>
          </div>

          {selectedHistory && (
            <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-2 text-xs text-blue-700">
              📍 Menampilkan lokasi dari history: {formatTime(selectedHistory.createdAt)}
            </div>
          )}
        </div>

        {/* Map */}
        <div className="bg-white rounded-2xl shadow overflow-hidden" style={{ height: '420px' }}>
          {loading ? (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-emerald-400" />
                <p>Memuat lokasi...</p>
              </div>
            </div>
          ) : displayedLocation ? (
            <MapComponent
              latitude={displayedLocation.latitude}
              longitude={displayedLocation.longitude}
              jamaahName={user?.name || 'Jamaah'}
              lastUpdated={formatTime(displayedLocation.createdAt)}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
              <MapPin className="w-12 h-12 text-gray-300" />
              <p>Jamaah belum membagikan lokasi</p>
              <p className="text-sm text-gray-400">Minta jamaah buka halaman Location Screen</p>
            </div>
          )}
        </div>

        {/* Auto refresh info */}
        <p className="text-center text-xs text-gray-400">
          Diperbarui otomatis setiap 15 detik • Terakhir: {lastRefresh.toLocaleTimeString('id-ID')}
        </p>

        {/* History Panel */}
        <div className="bg-white rounded-2xl shadow overflow-hidden">
          {/* Header History */}
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition"
          >
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-full">
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-left">
                <p className="font-semibold text-gray-700">Riwayat Lokasi</p>
                <p className="text-xs text-gray-400">{history.length} data tersimpan</p>
              </div>
            </div>
            {showHistory
              ? <ChevronUp className="w-5 h-5 text-gray-400" />
              : <ChevronDown className="w-5 h-5 text-gray-400" />
            }
          </button>

          {/* History List */}
          {showHistory && (
            <div className="border-t border-gray-100">
              {history.length === 0 ? (
                <div className="px-5 py-8 text-center text-gray-400 text-sm">
                  Belum ada riwayat lokasi
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                  {history.map((item, index) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedHistory(item);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition text-left ${
                        selectedHistory?.id === item.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                      }`}
                    >
                      {/* Nomor & indicator */}
                      <div className="flex flex-col items-center gap-1 min-w-[32px]">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0
                            ? 'bg-emerald-500 text-white'
                            : selectedHistory?.id === item.id
                              ? 'bg-blue-500 text-white'
                              : 'bg-gray-200 text-gray-600'
                        }`}>
                          {index === 0 ? '●' : index + 1}
                        </div>
                        {index < history.length - 1 && (
                          <div className="w-0.5 h-4 bg-gray-200" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-700">
                            {formatTime(item.createdAt)}
                          </p>
                          {index === 0 && (
                            <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                              Terbaru
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {item.latitude.toFixed(6)}, {item.longitude.toFixed(6)}
                        </p>
                        {item.accuracy && (
                          <p className="text-xs text-gray-400">±{Math.round(item.accuracy)}m akurasi</p>
                        )}
                      </div>

                      {/* Lihat di peta */}
                      <div className="text-xs text-blue-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>Lihat</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Footer History */}
              {history.length > 0 && (
                <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-400 text-center">
                  Menampilkan {history.length} lokasi terakhir • Klik baris untuk lihat di peta
                </div>
              )}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}