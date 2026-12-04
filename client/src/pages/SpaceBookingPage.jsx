import { useState, useEffect } from 'react';
import {
  CalendarClock,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  Trash2,
  FileText,
} from 'lucide-react';

const LIBRARY_SPACES = [
  {
    id: 'quiet-study-a',
    name: 'Quiet Study Room A',
    floor: 'Floor 2 — North Wing',
    capacity: 2,
    amenities: 'Power outlets, desk lamp, sound-insulated walls',
  },
  {
    id: 'collab-pod-1',
    name: 'Group Collaboration Pod 1',
    floor: 'Floor 3 — Commons',
    capacity: 6,
    amenities: 'Whiteboard, 55" display monitor, HDMI & USB-C',
  },
  {
    id: 'collab-pod-2',
    name: 'Group Collaboration Pod 2',
    floor: 'Floor 3 — Commons',
    capacity: 8,
    amenities: 'Dual whiteboards, conference speaker, modular tables',
  },
  {
    id: 'media-lab',
    name: 'Media & Audio Lab',
    floor: 'Floor 1 — Digital Studio',
    capacity: 4,
    amenities: 'Editing workstation, studio headphones, green screen',
  },
  {
    id: 'research-carrel-12',
    name: 'Research Carrel 12',
    floor: 'Floor 4 — Archives',
    capacity: 1,
    amenities: 'Individual study carrel, locker, archival lamp',
  },
];

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getBookingsStorageKey() {
  try {
    const rawUser = localStorage.getItem('user');
    const user = rawUser ? JSON.parse(rawUser) : null;
    const id = user?.email || user?.id || 'default';
    return `spaceBookings_${id}`;
  } catch {
    return 'spaceBookings_default';
  }
}

function loadSavedBookings() {
  try {
    const raw = localStorage.getItem(getBookingsStorageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SpaceBookingPage() {
  const [space, setSpace] = useState(LIBRARY_SPACES[0].id);
  const [date, setDate] = useState(getTodayDateString());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [purpose, setPurpose] = useState('');

  const [bookings, setBookings] = useState(loadSavedBookings);
  const [error, setError] = useState(null);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(getBookingsStorageKey(), JSON.stringify(bookings));
    } catch (err) {
      console.error('Failed to save space bookings:', err);
    }
  }, [bookings]);

  const selectedSpaceObj = LIBRARY_SPACES.find((s) => s.id === space) || LIBRARY_SPACES[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    setConfirmation(null);

    if (!space) {
      setError('Please choose a study space.');
      return;
    }

    if (!date) {
      setError('Please select a booking date.');
      return;
    }

    if (!startTime || !endTime) {
      setError('Please provide both a start time and an end time.');
      return;
    }

    if (endTime <= startTime) {
      setError('End time must be later than the start time.');
      return;
    }

    const newBooking = {
      id: Date.now(),
      spaceId: space,
      spaceName: selectedSpaceObj.name,
      floor: selectedSpaceObj.floor,
      date,
      startTime,
      endTime,
      purpose: purpose.trim(),
      createdAt: new Date().toISOString(),
    };

    setBookings((prev) => [newBooking, ...prev]);
    setConfirmation(
      `Reserved ${selectedSpaceObj.name} on ${date} from ${startTime} to ${endTime}.`,
    );
    setPurpose('');
  };

  const handleCancelBooking = (bookingId) => {
    setBookings((prev) => prev.filter((b) => b.id !== bookingId));
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-900 rounded-3xl p-8 text-white shadow-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-indigo-100 mb-3">
          <CalendarClock className="w-4 h-4" />
          <span>Protected Member Reservation Portal</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Book a Library Study Space
        </h1>
        <p className="text-indigo-100 text-sm mt-2 max-w-2xl">
          Reserve quiet study rooms, group collaboration pods, or media workstations for your upcoming session.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Controlled Space Booking Form */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          <h2 className="text-lg font-bold text-slate-900">Reservation Details</h2>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {confirmation && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-medium"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{confirmation}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Space Dropdown */}
            <div>
              <label
                htmlFor="space"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Select Space
              </label>
              <select
                id="space"
                name="space"
                value={space}
                onChange={(e) => setSpace(e.target.value)}
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {LIBRARY_SPACES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.floor} — Up to {item.capacity}{' '}
                    {item.capacity === 1 ? 'person' : 'people'})
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Space Info Card */}
            {selectedSpaceObj && (
              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs text-slate-700 space-y-1.5">
                <div className="flex items-center justify-between font-semibold text-indigo-900">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                    {selectedSpaceObj.floor}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-indigo-600" />
                    Capacity: {selectedSpaceObj.capacity}
                  </span>
                </div>
                <p className="text-slate-600">{selectedSpaceObj.amenities}</p>
              </div>
            )}

            {/* Date Input */}
            <div>
              <label
                htmlFor="date"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Date
              </label>
              <input
                id="date"
                name="date"
                type="date"
                min={getTodayDateString()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            {/* Start Time & End Time Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="startTime"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Start Time
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="startTime"
                    name="startTime"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="endTime"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  End Time
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="endTime"
                    name="endTime"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Optional Purpose */}
            <div>
              <label
                htmlFor="purpose"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Session Purpose (Optional)
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <textarea
                  id="purpose"
                  name="purpose"
                  rows={2}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="e.g., Study group review, thesis writing, project meeting..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
            >
              <CalendarClock className="w-4 h-4" />
              Confirm Space Reservation
            </button>
          </form>
        </section>

        {/* Upcoming Reservations Sidebar */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-5 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Your Space Bookings</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
              {bookings.length}
            </span>
          </div>

          {bookings.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm space-y-2 border border-dashed border-slate-200 rounded-2xl">
              <CalendarClock className="w-8 h-8 mx-auto text-slate-300" />
              <p>No space bookings scheduled yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">{booking.spaceName}</h3>
                      <p className="text-xs text-slate-500">{booking.floor}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancelBooking(booking.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      aria-label={`Cancel reservation for ${booking.spaceName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-indigo-700">
                    <span>{booking.date}</span>
                    <span>&bull;</span>
                    <span>
                      {booking.startTime} &ndash; {booking.endTime}
                    </span>
                  </div>

                  {booking.purpose && (
                    <p className="text-xs text-slate-600 italic">&ldquo;{booking.purpose}&rdquo;</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

