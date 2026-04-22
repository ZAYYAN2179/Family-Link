// frontend/src/app/dashboard/page.tsx
'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Cookies from 'js-cookie';
import { RefreshCw, LogOut, MapPin } from 'lucide-react';

const MapComponent = dynamic(() => import('@/components/MapComponent'), { ssr: false });

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [location, setLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const user = (() => {
    try { return JSON.parse(Cookies.get('user') || '{}'); }
    catch { return {}; }
  })();

  const fetchLocation = async () => {
    if (!user?.id) return;
    try {
      const res = await api.get(`/location/${user.id}`);
      setLocation(res.data);
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Gagal ambil lokasi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) { router.push('/login'); return; }
    fetchLocation();
    const interval = setInterval(fetchLocation, 15000); // refresh tiap 15 detik
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    Cookies.remove('token');
    Cookies.remove('user');
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-emerald-700 text-white px-6 py-4 flex items-center justify-between shadow">
        <div>
          <h1 className="text-xl font-bold">Family Link</h1>
          <p className="text-emerald-200 text-sm">Halo, {user?.name || 'Keluarga'}</p>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-2 bg-emerald-800 hover:bg-emerald-900 px-3 py-2 rounded-lg text-sm transition">
          <LogOut className="w-4 h-4" /> Keluar
        </button>
      </header>

      <main className="p-4 max-w-4xl mx-auto space-y-4">
        {/* Info Card */}
        <div className="bg-white rounded-2xl shadow p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-100 p-3 rounded-full">
              <MapPin className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-700">Lokasi Jamaah</p>
              {location ? (
                <>
                  <p className="text-xs text-gray-500">Lat: {location.latitude.toFixed(6)}, Lng: {location.longitude.toFixed(6)}</p>
                  <p className="text-xs text-gray-400">
                    Update: {new Date(location.createdAt).toLocaleString('id-ID')}
                  </p>
                </>
              ) : (
                <p className="text-xs text-gray-400">Belum ada data lokasi</p>
              )}
            </div>
          </div>
          <button
            onClick={fetchLocation}
            className="flex items-center gap-1 text-emerald-600 hover:text-emerald-800 text-sm"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {/* Map */}
        <div className="bg-white rounded-2xl shadow overflow-hidden" style={{ height: '450px' }}>
          {loading ? (
            <div className="h-full flex items-center justify-center text-gray-400">Memuat peta...</div>
          ) : location ? (
            <MapComponent
              latitude={location.latitude}
              longitude={location.longitude}
              jamaahName={user?.name || 'Jamaah'}
              lastUpdated={new Date(location.createdAt).toLocaleTimeString('id-ID')}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
              <MapPin className="w-12 h-12 text-gray-300" />
              <p>Jamaah belum membagikan lokasi</p>
              <p className="text-sm">Minta jamaah buka halaman Location Screen</p>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-400">
          Peta diperbarui otomatis setiap 15 detik • Terakhir refresh: {lastRefresh.toLocaleTimeString('id-ID')}
        </p>
      </main>
    </div>
  );
}