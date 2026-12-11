import React, { useState, useEffect } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { eventsApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { CalendarDays, Plus, Trash2, X, Clock, Edit3, CheckCircle2, AlertCircle } from 'lucide-react';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

export function AshramEventCalendar({ isAdmin: isAdminProp, showToast }) {
  const { user } = useAuth();
  const isAdmin = isAdminProp !== undefined ? isAdminProp : (user?.role === 'admin');

  const [events, setEvents] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date(2026, 8, 13)); // Current Sept 2026
  const [currentView, setCurrentView] = useState('month');
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showRsvpModal, setShowRsvpModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // RSVP Form State
  const [rsvpName, setRsvpName] = useState(user?.name || '');
  const [rsvpEmail, setRsvpEmail] = useState(user?.email || '');
  const [rsvpPhone, setRsvpPhone] = useState(user?.phone || '');
  const [rsvpSuccess, setRsvpSuccess] = useState(false);
  const [rsvpError, setRsvpError] = useState('');

  // Create Event Form State (Admin)
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('general');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [createError, setCreateError] = useState('');

  // Edit Event Form State (Admin)
  const [editId, setEditId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('general');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editError, setEditError] = useState('');

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await eventsApi.getAll();
      const formatted = (res.events || []).map(evt => ({
        ...evt,
        id: evt.id,
        title: evt.title,
        start: new Date(evt.start),
        end: new Date(evt.end),
      }));
      setEvents(formatted);
      setLoading(false);
    } catch (err) {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setShowRsvpModal(true);
    setRsvpSuccess(false);
    setRsvpError('');
  };

  const handleRsvpSubmit = async (e) => {
    e.preventDefault();
    if (!rsvpName || !rsvpEmail || !rsvpPhone) {
      setRsvpError('All fields are required.');
      return;
    }

    try {
      await eventsApi.rsvp(selectedEvent.id, rsvpName, rsvpEmail, rsvpPhone);
      setRsvpSuccess(true);
      showToast?.('RSVP submitted successfully!', 'success');
    } catch (err) {
      setRsvpError(err.message || 'Failed to submit RSVP.');
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!newTitle || !newStart || !newEnd) {
      setCreateError('Title, start time, and end time are required.');
      return;
    }

    try {
      await eventsApi.create({
        title: newTitle,
        start: new Date(newStart).toISOString(),
        end: new Date(newEnd).toISOString(),
        category: newCategory,
        description: newDesc,
      });

      setShowCreateModal(false);
      setNewTitle('');
      setNewStart('');
      setNewEnd('');
      setNewDesc('');
      showToast?.('Event created successfully!', 'success');
      fetchEvents();
    } catch (err) {
      setCreateError(err.message || 'Failed to create event.');
    }
  };

  const openEditModal = (event) => {
    setEditId(event.id);
    setEditTitle(event.title || '');
    setEditCategory(event.category || 'general');
    
    // Format dates to YYYY-MM-DDTHH:mm
    const toInputFormat = (d) => {
      const date = new Date(d);
      const pad = (n) => String(n).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    };

    setEditStart(event.start ? toInputFormat(event.start) : '');
    setEditEnd(event.end ? toInputFormat(event.end) : '');
    setEditDesc(event.description || '');
    setEditError('');
    setShowRsvpModal(false);
    setShowEditModal(true);
  };

  const handleUpdateEvent = async (e) => {
    e.preventDefault();
    setEditError('');

    if (!editTitle || !editStart || !editEnd) {
      setEditError('Title, start time, and end time are required.');
      return;
    }

    try {
      await eventsApi.update(editId, {
        title: editTitle,
        start: new Date(editStart).toISOString(),
        end: new Date(editEnd).toISOString(),
        category: editCategory,
        description: editDesc,
      });

      setShowEditModal(false);
      showToast?.('Event updated successfully!', 'success');
      fetchEvents();
    } catch (err) {
      setEditError(err.message || 'Failed to update event.');
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm('Are you sure you want to delete this event? This will also remove any booked RSVPs.')) return;
    try {
      await eventsApi.delete(id);
      setShowRsvpModal(false);
      showToast?.('Event deleted successfully!', 'success');
      fetchEvents();
    } catch (err) {
      alert(err.message || 'Failed to delete event');
    }
  };

  const eventStyleGetter = (event) => {
    let backgroundColor = '#f97316'; // orange-500
    if (event.category === 'healthcare') backgroundColor = '#059669'; // emerald-600
    if (event.category === 'feast') backgroundColor = '#d97706'; // amber-600
    if (event.category === 'celebration') backgroundColor = '#9333ea'; // purple-600

    return {
      style: {
        backgroundColor,
        borderRadius: '6px',
        opacity: 0.9,
        color: 'white',
        border: '0px',
        display: 'block',
        fontSize: '11px',
        fontWeight: 'bold',
      },
    };
  };

  return (
    <div className="space-y-4">
      {/* Calendar Header / Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-gray-100 gap-3">
        <div className="flex items-center space-x-2">
          <CalendarDays className="w-5 h-5 text-orange-600" />
          <h3 className="text-base sm:text-lg font-bold text-gray-900 font-serif-display">
            Ashram Schedule & Events
          </h3>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event (Admin)</span>
          </button>
        )}
      </div>

      {/* Main React-Big-Calendar */}
      <div className="h-[520px] bg-white rounded-2xl p-2">
        <BigCalendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          date={currentDate}
          onNavigate={(newDate) => setCurrentDate(newDate)}
          view={currentView}
          onView={(newView) => setCurrentView(newView)}
          onSelectEvent={handleSelectEvent}
          eventPropGetter={eventStyleGetter}
          views={['month', 'week', 'day']}
          className="font-sans text-xs"
        />
      </div>

      {/* View & RSVP Modal */}
      {showRsvpModal && selectedEvent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 relative shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowRsvpModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-orange-100 text-orange-800">
                  {selectedEvent.category || 'General'}
                </span>
                <h4 className="text-lg font-bold text-gray-900 mt-1">{selectedEvent.title}</h4>
                <p className="text-xs text-gray-500 mt-0.5 flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  <span>{format(selectedEvent.start, 'PPp')} - {format(selectedEvent.end, 'p')}</span>
                </p>
                {selectedEvent.description && (
                  <p className="mt-2 text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl border border-gray-100 leading-relaxed">
                    {selectedEvent.description}
                  </p>
                )}
              </div>

              {/* Admin Quick Action Controls */}
              {isAdmin && (
                <div className="flex items-center justify-end space-x-2 pt-2 pb-1 border-t border-b border-gray-100">
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedEvent)}
                    className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl text-xs font-bold flex items-center space-x-1 cursor-pointer transition-all shadow-2xs"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-amber-600" />
                    <span>Edit Event</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(selectedEvent.id)}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold rounded-xl cursor-pointer transition-all shadow-2xs flex items-center space-x-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              )}

              {/* RSVP Form */}
              {!rsvpSuccess ? (
                <form onSubmit={handleRsvpSubmit} className="space-y-3 pt-1">
                  <h5 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Book a Visit / RSVP</h5>
                  {rsvpError && <p className="text-[11px] font-bold text-red-600">{rsvpError}</p>}
                  
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Your Full Name"
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      required
                    />
                    <input
                      type="email"
                      placeholder="Your Email Address"
                      value={rsvpEmail}
                      onChange={(e) => setRsvpEmail(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      required
                    />
                    <input
                      type="tel"
                      placeholder="Your Contact Number"
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      required
                    />
                  </div>
                  
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer transition-all"
                  >
                    Confirm RSVP
                  </button>
                </form>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs text-center font-bold flex items-center justify-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>RSVP confirmed! We look forward to welcoming you.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Event Modal (Admin) */}
      {showEditModal && isAdmin && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 relative shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowEditModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <form onSubmit={handleUpdateEvent} className="space-y-4">
              <div>
                <h4 className="text-base font-bold text-gray-900">Edit Ashram Event</h4>
                <p className="text-[11px] text-gray-500">Update event timings, category, or description.</p>
              </div>

              {editError && <p className="text-[11px] font-bold text-red-600">{editError}</p>}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Event Title</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Start Time</label>
                    <input
                      type="datetime-local"
                      value={editStart}
                      onChange={(e) => setEditStart(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">End Time</label>
                    <input
                      type="datetime-local"
                      value={editEnd}
                      onChange={(e) => setEditEnd(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                  >
                    <option value="general">General Visit / RSVP</option>
                    <option value="healthcare">Healthcare / Medical Camp</option>
                    <option value="feast">Sponsorship Feast</option>
                    <option value="celebration">Celebration / Festival</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Description</label>
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white h-20 resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer transition-all"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Event Modal (Admin) */}
      {showCreateModal && isAdmin && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 relative shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <h4 className="text-base font-bold text-gray-900">Add New Event / Shift</h4>
                <p className="text-[11px] text-gray-500">Plan a medical camp or schedule visit slots.</p>
              </div>

              {createError && <p className="text-[11px] font-bold text-red-600">{createError}</p>}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Event Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Free Eye Checkup Camp"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Start Time</label>
                    <input
                      type="datetime-local"
                      value={newStart}
                      onChange={(e) => setNewStart(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">End Time</label>
                    <input
                      type="datetime-local"
                      value={newEnd}
                      onChange={(e) => setNewEnd(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                  >
                    <option value="general">General Visit / RSVP</option>
                    <option value="healthcare">Healthcare / Medical Camp</option>
                    <option value="feast">Sponsorship Feast</option>
                    <option value="celebration">Celebration / Festival</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Description</label>
                  <textarea
                    placeholder="Provide details about the session..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:border-orange-500 bg-white h-20 resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer transition-all"
              >
                Create Event
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AshramEventCalendar;
