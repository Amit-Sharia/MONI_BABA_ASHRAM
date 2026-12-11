import { download80GReceiptPDF } from "../utils/generate80GReceipt.js";
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User, Shield, ShieldCheck, Heart, LogOut, CheckCircle2, Plus, Trash2, MapPin, Camera, Upload,
  Video, Image as ImageIcon, X, Download, Star, FileText, Users, FileSignature,
  MessageSquare, Mail, BarChart3, Wallet, Layers, ArrowUpRight,
  ExternalLink, Search, RefreshCw, AlertCircle, Sparkles, Filter, ChevronRight, Check,
  LinkIcon, CloudUpload, TrendingUp, PieChart as PieIcon, FolderOpen, Play, Eye,
  Tag, Compass, Navigation, XCircle, Edit3, Clock, ChevronDown, ChevronUp, UserCheck, HeartHandshake, PhoneCall, Stethoscope, SlidersHorizontal
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip as ChartTooltip, CartesianGrid, PieChart, Pie, Cell, LineChart, Line, BarChart, Bar, Legend } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { BASE, galleryApi, donationsApi, locationsApi, authApi, getMediaUrl, volunteerApi, registrationsApi, contactApi, mediaSubmissionsApi, reviewsApi, mealApi } from '../api/client.js';
import { saveAs } from 'file-saver';
import { useSEO } from '../hooks/useSEO';
import { useTable } from '../hooks/useRefineData';
import { formatINR, formatDate } from '../utils/format.js';
import logo from '../assets/logo.webp';
import { useDropzone } from 'react-dropzone';
import { TableScrollSlider } from '../components/common/TableScrollSlider';
import { LocationPermissionModal } from '../components/common/LocationPermissionModal';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { AdminDirectUploadModal } from '../components/common/AlbumView.jsx';

function generatePDF(d) {
  return download80GReceiptPDF(d);
}

// ── Add Gallery Tab (Simple Drag & Drop) ──────────────────────────────────────
function AddGalleryTab({ showToast, setActiveTab, pendingMediaCount = 0 }) {
  const [albums, setAlbums] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedAlbum, setExpandedAlbum] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});

  // Create album form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newAlbum, setNewAlbum] = useState({ title: '', category: 'events', date_label: '', description: '' });
  const [albumDate, setAlbumDate] = useState(null);

  // Add media state (per album)
  const [addMediaFor, setAddMediaFor] = useState(null);
  const [urlInput, setUrlInput] = useState('');
  const [mediaTypeUrl, setMediaTypeUrl] = useState('image');
  const [captionInput, setCaptionInput] = useState('');
  const [showDirectUploadModal, setShowDirectUploadModal] = useState(false);
  const [directUploadFiles, setDirectUploadFiles] = useState([]);

  const token = typeof window !== 'undefined' ? localStorage.getItem('va_token') : '';
  const API_URL = import.meta.env.VITE_API_URL || '';
  const BASE = API_URL ? `${API_URL.replace(/\/$/, '')}/api` : '/api';

  const CORE_BASELINE_ALBUMS = [
    { id: "core-1", title: "Ashram Sanctuaries & Hill View Grounds", category: "campuses", description: "Picturesque surroundings of Anandham Hill View Stay at Kalhat Maval and the peaceful grounds of our Ashram.", media: [] },
    { id: "core-2", title: "Elder Care & Daily Living", category: "daily", description: "Candid moments of daily medical checkups, nutritious communal dining, and personal assistance.", media: [] },
    { id: "core-3", title: "Spiritual Serenity & Meditation", category: "spiritual", description: "Daily prayers, devotional aarti, peaceful meditation halls, and tranquil courtyards.", media: [] },
    { id: "core-4", title: "Recreation & Community Bonding", category: "daily", description: "Engaging moments of joy, music therapy, garden strolls, and community bonding.", media: [] },
    { id: "core-5", title: "Historic Milestone: Ghazal Bahaar", category: "celebrations", description: "A landmark cultural and musical evening organized to support our elderly residents.", media: [] }
  ];

  const load = useCallback((bypass = true) => {
    galleryApi.getAll(bypass).then(d => {
      const serverDeleted = (d.deleted_albums || []).map(x => String(x.title || x.raw_id || "").toLowerCase());
      const localDeleted = (() => {
        try { return JSON.parse(localStorage.getItem("va_deleted_album_ids") || "[]"); } catch { return []; }
      })();
      const allDeleted = Array.from(new Set([...serverDeleted, ...localDeleted.map(s => String(s).toLowerCase())]));

      try {
        localStorage.setItem("va_deleted_album_ids", JSON.stringify(allDeleted));
      } catch {}

      const fetched = (d.albums || []).filter(a => 
        !allDeleted.includes(String(a.id).toLowerCase()) && 
        !allDeleted.includes(String(a.title || "").toLowerCase())
      );

      const combined = [...fetched];
      CORE_BASELINE_ALBUMS.forEach(core => {
        const isDeleted = allDeleted.includes(String(core.id).toLowerCase()) || allDeleted.includes(String(core.title || "").toLowerCase());
        if (!isDeleted && !combined.some(c => (c.title || "").toLowerCase() === core.title.toLowerCase())) {
          combined.push(core);
        }
      });
      setAlbums(combined);
      setLoading(false);
    }).catch(() => {
      const deletedAlbumIds = (() => {
        try { return JSON.parse(localStorage.getItem('va_deleted_album_ids') || '[]'); } catch { return []; }
      })();
      const fallback = CORE_BASELINE_ALBUMS.filter(core => 
        !deletedAlbumIds.includes(String(core.id)) && 
        !deletedAlbumIds.includes(String(core.title || '').toLowerCase())
      );
      setAlbums(fallback);
      setLoading(false);
    });
    galleryApi.getRequests().then(d => {
      if (d.requests) setPendingRequests(d.requests.filter(r => r.status === 'pending'));
    }).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const handleSync = () => load();
    window.addEventListener('gallery_updated', handleSync);
    const handleStorage = (e) => {
      if (e.key === 'va_gallery_sync_ts') load();
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('gallery_updated', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [load]);

  // Sync date picker to newAlbum.date_label
  useEffect(() => {
    if (albumDate) {
      setNewAlbum(prev => ({ ...prev, date_label: albumDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) }));
    }
  }, [albumDate]);

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    const title = newAlbum.title.trim();
    if (!title) return;

    // 1. Remove from local deleted storage so it is never suppressed
    try {
      const deleted = JSON.parse(localStorage.getItem("va_deleted_album_ids") || "[]");
      const filtered = deleted.filter(x => String(x).toLowerCase() !== title.toLowerCase());
      localStorage.setItem("va_deleted_album_ids", JSON.stringify(filtered));
    } catch {}

    // 2. 0ms Instant Optimistic UI insertion
    const tempId = "temp-" + Date.now();
    const optimisticAlbum = {
      id: tempId,
      title,
      category: newAlbum.category || "events",
      date_label: newAlbum.date_label || "",
      description: newAlbum.description || "",
      cover_url: null,
      media: [],
      items_count: 0
    };
    setAlbums(prev => [optimisticAlbum, ...prev]);
    setShowCreateForm(false);
    setNewAlbum({ title: "", category: "events", date_label: "", description: "" });
    setAlbumDate(null);
    showToast?.("Album " + title + " created!", "success");

    // 3. Dispatch global sync event
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("gallery_updated"));
      localStorage.setItem("va_gallery_sync_ts", Date.now().toString());
    }

    try {
      const res = await galleryApi.createAlbum({
        title,
        category: optimisticAlbum.category,
        date_label: optimisticAlbum.date_label,
        description: optimisticAlbum.description
      });
      if (res?.album) {
        setAlbums(prev => prev.map(a => a.id === tempId ? { ...res.album, media: [] } : a));
      }
      load(true);
    } catch (err) {
      setAlbums(prev => prev.filter(a => a.id !== tempId));
      showToast?.(err.message, "error");
    }
  };

  // Drag-and-drop upload using react-dropzone
  const onDrop = useCallback((acceptedFiles) => {
    if (!acceptedFiles || !acceptedFiles.length) return;
    setDirectUploadFiles(acceptedFiles);
    setShowDirectUploadModal(true);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.tiff', '.heic', '.heif', '.raw'],
      'video/*': ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.3gp', '.m4v', '.ogv'],
    },
    maxSize: 100 * 1024 * 1024, // 100MB
    multiple: true,
    disabled: uploading,
  });

  const handleUrlAdd = async () => {
    if (!urlInput.trim() || !addMediaFor) return;
    try {
      await galleryApi.addByUrl(addMediaFor, urlInput.trim(), captionInput.trim(), mediaTypeUrl);
      setUrlInput('');
      setCaptionInput('');
      load();
      showToast?.('Media added from URL!', 'success');
    } catch (err) { showToast?.(err.message, 'error'); }
  };

  const handleSetCover = async (mediaId) => {
    // 0ms instant optimistic update
    setAlbums(prev => prev.map(a => ({
      ...a,
      media: (a.media || []).map(m => ({
        ...m,
        is_cover: m.id === mediaId ? 1 : 0
      }))
    })));
    showToast?.('Cover updated!', 'success');
    try {
      await galleryApi.setCover(mediaId);
      load(true);
    } catch (err) {
      load(true);
      showToast?.(err.message, 'error');
    }
  };

  const handleDeleteMedia = async (mediaId, mediaUrl) => {
    if (!window.confirm('Delete this media file permanently?')) return;

    // 1. Instant 0ms optimistic removal from UI
    setAlbums(prev => prev.map(alb => ({
      ...alb,
      media: (alb.media || []).filter(item => 
        String(item.id) !== String(mediaId) &&
        String(item.media_number) !== String(mediaId) &&
        (!mediaUrl || item.url !== mediaUrl)
      )
    })));

    try {
      const stored = JSON.parse(localStorage.getItem('va_deleted_media_ids') || '[]');
      if (!stored.includes(mediaId)) stored.push(mediaId);
      if (mediaUrl && !stored.includes(mediaUrl)) stored.push(mediaUrl);
      localStorage.setItem('va_deleted_media_ids', JSON.stringify(stored));
    } catch {}

    showToast?.('Media deleted successfully.', 'success');

    // 2. Background server call
    try {
      await galleryApi.deleteMedia(mediaId, { url: mediaUrl });
      setTimeout(() => load(true), 250);
    } catch (err) {
      const msg = (err.message || '').toLowerCase();
      if (!msg.includes('not found') && !msg.includes('404')) {
        console.warn('[Admin Delete Media Notice]:', err.message);
      }
      setTimeout(() => load(true), 300);
    }
  };

  const handleDeleteAlbum = async (albumId) => {
    const albumToDelete = albums.find(a => String(a.id) === String(albumId));
    if (!window.confirm(`Delete "${albumToDelete?.title || 'this album'}" permanently and all its photos?`)) return;

    // 1. Instant 0ms optimistic UI removal
    setAlbums(prev => prev.filter(a => String(a.id) !== String(albumId)));
    if (String(expandedAlbum) === String(albumId)) setExpandedAlbum(null);
    if (String(addMediaFor) === String(albumId)) setAddMediaFor(null);

    // 2. Persist deleted album IDs and titles to localStorage so they NEVER reappear!
    try {
      const deleted = JSON.parse(localStorage.getItem('va_deleted_album_ids') || '[]');
      const toStore = [String(albumId), String(albumToDelete?.title || '').toLowerCase()].filter(Boolean);
      toStore.forEach(item => { if (!deleted.includes(item)) deleted.push(item); });
      localStorage.setItem('va_deleted_album_ids', JSON.stringify(deleted));
    } catch {}

    showToast?.('Album deleted permanently.', 'info');

    // 3. Background server call
    try {
      await galleryApi.deleteAlbum(albumId);
      load(true);
    } catch (err) {
      load(true);
      showToast?.(err.message, 'error');
    }
  };

  const handleApproveRequest = async (id) => {
    setPendingRequests(prev => prev.filter(r => r.id !== id));
    showToast?.('Media approved & published!', 'success');
    try {
      await galleryApi.approveRequest(id);
      load(true);
    } catch (err) { 
      load(true);
      showToast?.(err.message, 'error'); 
    }
  };

  const handleRejectRequest = async (id) => {
    setPendingRequests(prev => prev.filter(r => r.id !== id));
    showToast?.('Media request rejected.', 'info');
    try {
      await galleryApi.rejectRequest(id);
      load(true);
    } catch (err) { 
      load(true);
      showToast?.(err.message, 'error'); 
    }
  };

  const currentAlbum = albums.find(a => String(a.id) === String(expandedAlbum) || (String(expandedAlbum).includes('core-1') && (a.title || '').toLowerCase().includes('hill view')));

  if (loading) return <div className="text-center py-12 text-gray-400 text-sm font-medium">Loading gallery...</div>;

  /* ── LEVEL 2: inside one album ─────────────────────────────── */
  if (currentAlbum) {
    const media = currentAlbum.media || [];
    return (
      <div className="space-y-5">
        {/* Big, obvious Back button */}
        <button
          onClick={() => { setExpandedAlbum(null); setAddMediaFor(null); }}
          className="flex items-center space-x-2 px-5 py-3 bg-white border-2 border-gray-200 hover:border-orange-400 hover:bg-orange-50 text-gray-700 hover:text-orange-700 text-sm font-bold rounded-2xl cursor-pointer transition-all"
        >
          <span className="text-lg leading-none">←</span>
          <span>Back to All Albums</span>
        </button>

        {/* Album header — large and clear with album switcher */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <h3 className="text-xl font-bold text-gray-900">{currentAlbum.title}</h3>
              <p className="text-sm text-gray-500 mt-0.5">
                {media.length} {media.length === 1 ? 'item' : 'items'} · {currentAlbum.category}
              </p>
            </div>
            <select
              value={currentAlbum.id}
              onChange={e => {
                const rawVal = e.target.value;
                const targetId = isNaN(Number(rawVal)) ? rawVal : Number(rawVal);
                setExpandedAlbum(targetId);
                setAddMediaFor(targetId);
              }}
              className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 bg-white shadow-xs focus:border-orange-500 outline-none cursor-pointer hover:border-orange-300"
            >
              {albums.map(a => (
                <option key={a.id} value={a.id}>Switch to: 📁 {a.title}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setDirectUploadFiles([]); setShowDirectUploadModal(true); }}
              className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-xs transition-all cursor-pointer flex items-center space-x-2"
            >
              <CloudUpload className="w-4 h-4" />
              <span>+ Add Media to this Album</span>
            </button>
            <button
              onClick={() => handleDeleteAlbum(currentAlbum.id)}
              className="px-4 py-2.5 bg-white border-2 border-red-200 text-red-600 hover:bg-red-50 text-sm font-bold rounded-2xl cursor-pointer transition-all"
            >
              Delete This Album
            </button>
          </div>
        </div>

        {/* ONE unified upload zone — drag AND click, big targets, plain words */}
        <div
          {...getRootProps()}
          className={`border-4 border-dashed rounded-3xl p-10 text-center cursor-pointer transition-all ${
            isDragActive
              ? 'border-orange-500 bg-orange-50'
              : 'border-gray-300 bg-white hover:border-orange-400 hover:bg-orange-50/30'
          } ${uploading ? 'pointer-events-none opacity-70' : ''}`}
        >
          <input {...getInputProps()} />
          <CloudUpload className={`w-14 h-14 mx-auto mb-4 ${isDragActive ? 'text-orange-500' : 'text-gray-400'}`} />
          {uploading ? (
            <div className="space-y-3">
              <p className="text-lg font-bold text-orange-600">Uploading…</p>
              <div className="w-full max-w-sm mx-auto bg-gray-200 rounded-full h-3">
                <div
                  className="bg-orange-500 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${Object.values(uploadProgress).reduce((a, b) => a + b, 0) / Math.max(Object.keys(uploadProgress).length, 1)}%` }}
                />
              </div>
              {Object.entries(uploadProgress).map(([name, pct]) => (
                <p key={name} className="text-xs text-gray-500 truncate">{name}: {pct}%</p>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-lg font-bold text-gray-800">
                {isDragActive ? 'Drop the files here' : 'Drag photos or videos here'}
              </p>
              <p className="text-sm text-gray-500">or <span className="text-orange-600 font-bold underline">click to choose files</span> from your computer</p>
              <p className="text-xs text-gray-400 mt-2">Photos and videos · up to 100MB per file</p>
              {captionInput !== '' && <p className="text-xs text-gray-400">Caption "{captionInput}" will be applied</p>}
            </div>
          )}
        </div>

        {/* Optional caption + link alternative — secondary, collapsed by default */}
        <details className="rounded-2xl border border-gray-200 bg-white">
          <summary className="px-5 py-3 text-sm font-bold text-gray-600 cursor-pointer select-none">More options — add a caption, or paste a YouTube link instead of uploading</summary>
          <div className="px-5 pb-5 space-y-3 border-t border-gray-100 pt-4">
            <input
              value={captionInput}
              onChange={e => setCaptionInput(e.target.value)}
              placeholder="Caption for the next files you add (optional)"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none bg-white focus:border-orange-500"
            />
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
                placeholder="Paste a YouTube video link (https://youtube.com/watch?v=…)"
                className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none bg-white focus:border-orange-500"
                onKeyDown={e => { if (e.key === 'Enter') handleUrlAdd(); }}
              />
              <select value={mediaTypeUrl} onChange={e => setMediaTypeUrl(e.target.value)} className="px-4 py-3 rounded-xl border border-gray-200 text-sm bg-white outline-none">
                <option value="image">It is a Photo</option>
                <option value="video">It is a Video</option>
              </select>
              <button
                onClick={handleUrlAdd}
                className="px-6 py-3 bg-gray-900 text-white text-sm font-bold rounded-xl cursor-pointer hover:bg-gray-800 whitespace-nowrap"
              >
                Add Link
              </button>
            </div>
          </div>
        </details>

        {/* Media grid — LARGE tiles with plain-language status under each */}
        {media.length === 0 ? (
          <div className="text-center py-14 border-2 border-dashed border-gray-200 rounded-3xl">
            <Camera className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="text-base font-bold text-gray-500">This album is empty</p>
            <p className="text-sm text-gray-400 mt-1">Add photos or videos using the box above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {media.map(m => (
              <div key={m.id} className={`rounded-2xl border-2 overflow-hidden bg-white ${m.is_cover ? 'border-orange-500' : 'border-gray-200'}`}>
                <div className="relative aspect-square bg-gray-100">
                  {m.media_type === 'video' ? (
                    m.thumbnail_url ? (
                      <img loading="lazy" decoding="async" src={getMediaUrl(m.thumbnail_url)} alt={m.caption || 'Video'} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 text-white gap-1.5">
                        <Video className="w-7 h-7 opacity-70" />
                        <span className="text-[10px] font-semibold opacity-70">Video</span>
                      </div>
                    )
                  ) : (
                    <img src={getMediaUrl(m.thumbnail_url || m.url)} alt={m.caption || 'Photo'} loading="lazy" className="w-full h-full object-cover" />
                  )}
                  {m.is_cover && (
                    <span className="absolute top-2 left-2 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-lg">Album Cover</span>
                  )}
                  {m.media_type === 'video' && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                        <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                      </div>
                    </div>
                  )}
                </div>
                {/* Plain-language status — always text, never icon-only */}
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-gray-600 bg-gray-50 px-2.5 py-1 rounded-xl border border-gray-100">
                    <span className="font-mono text-orange-600 font-bold" title="Media Tracking Number">#{m.media_number || m.id}</span>
                    <div className="flex items-center space-x-1">
                      <span className="text-[10px] text-gray-500 uppercase font-bold">Pos:</span>
                      <input
                        type="number"
                        min="1"
                        key={m.display_order || 1}
                        defaultValue={m.display_order || 1}
                        onBlur={async (e) => {
                          const newPos = parseInt(e.target.value, 10);
                          if (!isNaN(newPos) && newPos !== m.display_order) {
                            // 0ms instant local sort & position update
                            setAlbums(prev => prev.map(alb => ({
                              ...alb,
                              media: (alb.media || []).map(item => item.id === m.id ? { ...item, display_order: newPos } : item)
                                .sort((a, b) => (a.display_order || 999) - (b.display_order || 999))
                            })));
                            showToast?.(`Position updated to #${newPos}`, 'success');
                            try {
                              await galleryApi.updatePosition(m.id, newPos);
                            } catch (err) {
                              showToast?.(err.message, 'error');
                              load(true);
                            }
                          }
                        }}
                        onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
                        className="w-12 text-center text-xs font-bold bg-white border border-gray-300 rounded px-1 py-0.5 focus:border-orange-500 outline-none"
                        title="Display Position in album"
                      />
                    </div>
                  </div>
                  <p className="text-xs font-bold text-gray-800 truncate">
                    {m.media_type === 'video' ? 'Video' : 'Photo'}{m.caption ? ` — ${m.caption}` : ''}
                  </p>
                  {m.status === 'processing' ? (
                    <p className="flex items-center gap-1.5 text-xs font-bold text-amber-600">
                      <span className="w-3 h-3 border-2 border-amber-300 border-t-amber-600 rounded-full animate-spin" />
                      Processing video…
                    </p>
                  ) : m.status === 'failed' ? (
                    <p className="text-xs font-bold text-red-600">Failed</p>
                  ) : (
                    <p className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                    </p>
                  )}
                  <div className="flex gap-2 pt-1">
                    {!m.is_cover && m.media_type === 'image' && (
                      <button onClick={() => handleSetCover(m.id)} className="flex-1 px-2 py-1.5 bg-amber-100 text-amber-800 text-[11px] font-bold rounded-lg cursor-pointer hover:bg-amber-200">
                        Make Cover
                      </button>
                    )}
                    <button onClick={() => handleDeleteMedia(m.id, m.url)} className="flex-1 px-2 py-1.5 bg-red-100 text-red-700 text-[11px] font-bold rounded-lg cursor-pointer hover:bg-red-200">
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Admin Direct Upload & Folder Choice Modal mounted for Level 2 */}
        {showDirectUploadModal && (
          <AdminDirectUploadModal
            isOpen={showDirectUploadModal}
            onClose={() => { setShowDirectUploadModal(false); setDirectUploadFiles([]); }}
            allAlbums={albums}
            defaultAlbum={currentAlbum}
            initialFiles={directUploadFiles}
            onSuccess={({ targetId, uploadedMedia }) => {
              if (uploadedMedia && uploadedMedia.length) {
                setAlbums(prev => prev.map(a => {
                  if (String(a.id) === String(targetId) || String(a.id) === String(expandedAlbum)) {
                    return {
                      ...a,
                      media: [...uploadedMedia, ...(a.media || [])]
                    };
                  }
                  return a;
                }));
              }
              load(true);
              if (targetId) {
                const resolvedId = isNaN(Number(targetId)) ? targetId : Number(targetId);
                setExpandedAlbum(resolvedId);
                setAddMediaFor(resolvedId);
              }
            }}
            showToast={showToast}
          />
        )}
      </div>
    );
  }

  /* ── LEVEL 1: all albums ───────────────────────────────────── */
  return (
    <div className="space-y-5">

      {/* User-Submitted Media Approval Quick Banner */}
      {pendingMediaCount > 0 && (
        <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-gray-900 text-sm">User-Submitted Media Pending Review</h4>
                <span className="px-2 py-0.5 rounded-full bg-orange-200 text-orange-800 text-[10px] font-extrabold">{pendingMediaCount} Pending</span>
              </div>
              <p className="text-xs text-gray-600 mt-0.5">Public visitors have submitted photos & videos awaiting your approval.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab?.('media-approvals')}
            className="px-4 py-2 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-bold text-xs rounded-xl shadow transition-all cursor-pointer shrink-0 flex items-center space-x-1.5"
          >
            <span>Review Submitted Media ({pendingMediaCount})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Moderation Queue (if any) */}
      {pendingRequests.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-md bg-amber-200 text-amber-900 text-xs font-bold uppercase tracking-wider">
              Photos Waiting for Approval ({pendingRequests.length})
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pendingRequests.map(req => (
              <div key={req.id} className="p-3 rounded-xl bg-white border border-amber-200 flex items-center space-x-3">
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                  {req.media_type === 'video' ? (
                    req.thumbnail_url ? (
                      <img loading="lazy" decoding="async" src={getMediaUrl(req.thumbnail_url)} alt={req.caption} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-900"><Video className="w-5 h-5 text-white/70" /></div>
                    )
                  ) : (
                    <img src={getMediaUrl(req.url)} alt={req.caption} loading="lazy" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-bold text-gray-900 truncate">{req.album_title || 'Ashram Event'}</p>
                  <p className="text-[11px] text-gray-500 truncate">Sent by: {req.sender_name}</p>
                  <div className="flex items-center space-x-2 pt-0.5">
                    <button onClick={() => handleApproveRequest(req.id)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 cursor-pointer">Approve</button>
                    <button onClick={() => handleRejectRequest(req.id)} className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700 cursor-pointer">Reject</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Header with big Create button & Submitted Media button */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Photo & Video Albums</h3>
          <p className="text-sm text-gray-500">Click an album to add photos or videos to it.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab?.('media-approvals')}
            className="px-4 py-3 bg-white border border-orange-300 hover:border-orange-500 text-orange-700 hover:bg-orange-50 text-xs sm:text-sm font-bold rounded-2xl cursor-pointer flex items-center space-x-2 transition-all shadow-sm"
          >
            <CloudUpload className="w-4 h-4 text-orange-600" />
            <span>Submitted Media {pendingMediaCount > 0 ? `(${pendingMediaCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => { setDirectUploadFiles([]); setShowDirectUploadModal(true); }}
            className="px-5 py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-md transition-all cursor-pointer flex items-center space-x-2"
          >
            <CloudUpload className="w-4 h-4" />
            <span>Upload Media Directly</span>
          </button>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-bold rounded-2xl hover:shadow-lg cursor-pointer flex items-center space-x-2 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Create New Album</span>
          </button>
        </div>
      </div>

      {/* Create Album Form — bigger fields and buttons */}
      {showCreateForm && (
        <form onSubmit={handleCreateAlbum} className="p-5 rounded-2xl bg-gray-50 border border-gray-200/80 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={newAlbum.title}
              onChange={e => setNewAlbum({ ...newAlbum, title: e.target.value })}
              placeholder="Album Title (required)"
              required
              autoFocus
              className="px-4 py-3 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none bg-white"
            />
            <select
              value={newAlbum.category}
              onChange={e => setNewAlbum({ ...newAlbum, category: e.target.value })}
              className="px-4 py-3 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none bg-white font-medium text-gray-800 cursor-pointer"
            >
              <option value="Daily Life">📁 Daily Life & Seva</option>
              <option value="Elder Activities">📁 Elder Activities & Recreation</option>
              <option value="Cultural Events">📁 Cultural Events & Bhajans</option>
              <option value="Festivals">📁 Festivals & Celebrations</option>
              <option value="Medical & Care">📁 Medical & Healthcare</option>
              <option value="Volunteers">📁 Volunteers & Seva</option>
              <option value="Ashram Life">📁 Ashram Life & Campus</option>
              <option value="Fundraising Events">📁 Fundraising & Donors</option>
              <option value="Lonavala Project">📁 Lonavala Project</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DatePicker
              selected={albumDate}
              onChange={setAlbumDate}
              placeholderText="Pick a date"
              dateFormat="MMM yyyy"
              showMonthYearPicker
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none bg-white"
              wrapperClassName="w-full"
            />
            <input
              value={newAlbum.description}
              onChange={e => setNewAlbum({ ...newAlbum, description: e.target.value })}
              placeholder="Short description (optional)"
              className="px-4 py-3 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none bg-white"
            />
          </div>
          <div className="flex items-center space-x-3">
            <button type="submit" className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-bold rounded-xl hover:shadow-lg cursor-pointer transition-all">
              Create Album
            </button>
            <button type="button" onClick={() => setShowCreateForm(false)} className="px-6 py-3 bg-gray-200 text-gray-700 text-sm font-bold rounded-xl hover:bg-gray-300 cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Album tiles — big visual covers with item counts */}
      {albums.length === 0 && !showCreateForm ? (
        <div className="text-center py-16 text-gray-400 border-2 border-dashed border-gray-200 rounded-3xl">
          <Camera className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-base font-bold text-gray-500">No albums yet</p>
          <p className="text-sm mt-1">Press the orange "Create New Album" button to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {albums.map(album => (
            <div
              key={album.id}
              className="group rounded-3xl bg-white border-2 border-gray-200 hover:border-orange-400 overflow-hidden cursor-pointer shadow-sm hover:shadow-xl transition-all"
              onClick={() => { setExpandedAlbum(album.id); setAddMediaFor(album.id); }}
            >
              <div className="relative aspect-video bg-gradient-to-br from-orange-100 to-amber-50">
                {album.cover_url ? (
                  <img loading="lazy" decoding="async" src={getMediaUrl(album.cover_url)} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-10 h-10 text-orange-300" />
                  </div>
                )}
                <span className="absolute top-3 right-3 bg-white/95 text-gray-800 text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                  {(album.media || []).length} {(album.media || []).length === 1 ? 'item' : 'items'}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-bold text-base text-gray-900 truncate">{album.title}</h4>
                  <p className="text-xs text-gray-500 mt-0.5">{album.category}{album.date_label ? ` · ${album.date_label}` : ''}</p>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); handleDeleteAlbum(album.id); }}
                  className="px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-50 rounded-xl cursor-pointer transition-all border border-transparent hover:border-red-200 shrink-0"
                  title="Delete this album"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Admin Direct Upload & Folder Choice Modal */}
      {showDirectUploadModal && (
        <AdminDirectUploadModal
          isOpen={showDirectUploadModal}
          onClose={() => { setShowDirectUploadModal(false); setDirectUploadFiles([]); }}
          allAlbums={albums}
          defaultAlbum={currentAlbum}
          initialFiles={directUploadFiles}
          onSuccess={({ targetId }) => {
            load(true);
            if (targetId) {
              const resolvedId = isNaN(Number(targetId)) ? targetId : Number(targetId);
              setExpandedAlbum(resolvedId);
              setAddMediaFor(resolvedId);
            }
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}

// ── Financials: Donations & Receipts Tab (Unified with Official Token & Verification) ───────────
function DonationsTab({ isAdmin, showToast }) {
  const donationsTableRef = useRef(null);
  const fetchFn = isAdmin ? donationsApi.getAllDonations : donationsApi.getMyDonations;

  const {
    tableQueryResult: { data: donations, loading, refetch },
    current,
    setCurrent,
    pageSize,
    setPageSize,
    total,
    sorters,
    setSorters,
    setFilters,
  } = useTable({
    resource: 'donations',
    fetchFn,
    initialPageSize: 10,
  });

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | PENDING | VERIFIED | REJECTED
  const [searchTerm, setSearchTerm] = useState('');

  // Quick Official Token Modal state
  const [tokenModalData, setTokenModalData] = useState(null); // { donation, token }
  const [isSavingToken, setIsSavingToken] = useState(false);

  // Verification Modal state
  const [verifyingDonation, setVerifyingDonation] = useState(null);
  const [verifyToken, setVerifyToken] = useState('');
  const [verifyRef, setVerifyRef] = useState('');
  const [verifyNote, setVerifyNote] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Reject Modal state
  const [rejectingDonation, setRejectingDonation] = useState(null);
  const [rejectReason, setRejectReason] = useState('Payment reference could not be verified against bank statements.');
  const [isRejecting, setIsRejecting] = useState(false);

  // Manual Edit Details Modal state
  const [editingDonation, setEditingDonation] = useState(null);
  const [editFormData, setEditFormData] = useState({
    donor_name: '',
    donor_email: '',
    donor_phone: '',
    amount: '',
    message: '',
    payment_token: '',
    payment_reference: '',
    payment_status: 'PENDING',
    verification_note: ''
  });
  const [isUpdatingDetails, setIsUpdatingDetails] = useState(false);

  // Auto-refresh live in background (silent: true) without causing whole page reload or loading flicker
  useEffect(() => {
    const timer = setInterval(() => {
      refetch(true);
    }, 12000);
    return () => clearInterval(timer);
  }, [refetch]);

  const handleSort = (field) => {
    const order = sorters.field === field && sorters.order === 'asc' ? 'desc' : 'asc';
    setSorters({ field, order });
  };

  // Quick Official Token handlers
  const openTokenModal = (d) => {
    setTokenModalData({
      donation: d,
      token: d.payment_token || ''
    });
  };

  const handleSaveQuickToken = async () => {
    if (!tokenModalData) return;
    setIsSavingToken(true);
    try {
      const newToken = (tokenModalData.token || '').trim();
      await donationsApi.updateDetails(tokenModalData.donation.id, {
        payment_token: newToken
      });
      showToast?.(`Official token saved for Receipt #${tokenModalData.donation.receipt_no || tokenModalData.donation.id}!`, 'success');
      setTokenModalData(null);
      refetch();
    } catch (err) {
      showToast?.(err.message || 'Error updating official token', 'error');
    } finally {
      setIsSavingToken(false);
    }
  };

  // Verify handlers
  const openVerifyModal = (d) => {
    setVerifyingDonation(d);
    setVerifyToken(d.payment_token || `SBMS-TR-${Date.now().toString().slice(-6)}`);
    setVerifyRef(d.payment_reference || d.txn_id || '');
    setVerifyNote('Verified by Ashram Administrator');
  };

  const handleConfirmVerify = async () => {
    if (!verifyingDonation) return;
    setIsVerifying(true);
    try {
      await donationsApi.verifyDonation(verifyingDonation.id, {
        payment_token: verifyToken.trim() || `SBMS-TR-${Date.now().toString().slice(-6)}`,
        payment_reference: verifyRef.trim() || verifyingDonation.payment_reference || verifyingDonation.txn_id,
        verification_note: verifyNote.trim() || 'Verified by Ashram Administrator'
      });
      showToast?.(`Donation #${verifyingDonation.receipt_no || verifyingDonation.id} verified! 80G tax receipt issued.`, 'success');
      setVerifyingDonation(null);
      refetch();
    } catch (err) {
      showToast?.(err.message || 'Error verifying donation', 'error');
    } finally {
      setIsVerifying(false);
    }
  };

  // Reject handlers
  const openRejectModal = (d) => {
    setRejectingDonation(d);
    setRejectReason('Payment reference could not be verified against bank statements.');
  };

  const handleConfirmReject = async () => {
    if (!rejectingDonation) return;
    setIsRejecting(true);
    try {
      await donationsApi.rejectDonation(rejectingDonation.id, {
        verification_note: rejectReason.trim()
      });
      showToast?.(`Donation #${rejectingDonation.receipt_no || rejectingDonation.id} marked as rejected.`, 'info');
      setRejectingDonation(null);
      refetch();
    } catch (err) {
      showToast?.(err.message || 'Error rejecting donation', 'error');
    } finally {
      setIsRejecting(false);
    }
  };

  // Manual Edit Details handlers
  const openEditModal = (d) => {
    setEditingDonation(d);
    setEditFormData({
      donor_name: d.donor_name || '',
      donor_email: d.donor_email || '',
      donor_phone: d.donor_phone || '',
      amount: String(d.amount || ''),
      message: d.message || '',
      payment_token: d.payment_token || '',
      payment_reference: d.payment_reference || d.txn_id || '',
      payment_status: (d.payment_status || (d.status === 'verified' ? 'VERIFIED' : 'PENDING')).toUpperCase(),
      verification_note: d.verification_note || ''
    });
  };

  const handleSaveManualEdit = async (e) => {
    e.preventDefault();
    if (!editingDonation) return;
    setIsUpdatingDetails(true);
    try {
      await donationsApi.updateDetails(editingDonation.id, {
        donor_name: editFormData.donor_name.trim(),
        donor_email: editFormData.donor_email.trim(),
        donor_phone: editFormData.donor_phone.trim(),
        amount: parseFloat(editFormData.amount) || editingDonation.amount,
        message: editFormData.message.trim(),
        payment_token: editFormData.payment_token.trim(),
        payment_reference: editFormData.payment_reference.trim(),
        payment_status: editFormData.payment_status,
        verification_note: editFormData.verification_note.trim()
      });
      showToast?.(`Donation #${editingDonation.receipt_no || editingDonation.id} details updated successfully!`, 'success');
      setEditingDonation(null);
      refetch();
    } catch (err) {
      showToast?.(err.message || 'Error updating donation details', 'error');
    } finally {
      setIsUpdatingDetails(false);
    }
  };

  // Filtered donations with automatic verified status detection
  const displayedDonations = donations.filter(d => {
    const isV = d.status === 'verified' || d.payment_status === 'COMPLETED' || d.payment_status === 'VERIFIED';
    const isR = d.status === 'rejected' || d.payment_status === 'REJECTED';
    const isP = !isV && !isR;

    if (statusFilter === 'PENDING' && !isP) return false;
    if (statusFilter === 'VERIFIED' && !isV) return false;
    if (statusFilter === 'REJECTED' && !isR) return false;

    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (d.donor_name && d.donor_name.toLowerCase().includes(q)) ||
      (d.receipt_no && d.receipt_no.toLowerCase().includes(q)) ||
      (d.donor_email && d.donor_email.toLowerCase().includes(q)) ||
      (d.payment_token && d.payment_token.toLowerCase().includes(q)) ||
      (d.payment_reference && d.payment_reference.toLowerCase().includes(q)) ||
      (d.txn_id && d.txn_id.toLowerCase().includes(q)) || (d.donor_phone && d.donor_phone.includes(q)) || (d.donor_pan && d.donor_pan.toLowerCase().includes(q))
    );
  });

  const pendingCount = donations.filter(d => (d.status === 'pending' && d.payment_status !== 'COMPLETED' && d.payment_status !== 'VERIFIED')).length;
  const verifiedCount = donations.filter(d => (d.status === 'verified' || d.payment_status === 'COMPLETED' || d.payment_status === 'VERIFIED')).length;

  if (loading) return <div className="text-center py-12 text-gray-400 text-xs font-medium">Loading donation records...</div>;

  return (
    <div className="space-y-4">
      {/* Header with Title & Metrics */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="text-lg font-bold text-gray-900">{isAdmin ? 'Financials: Donations & Receipts' : 'My Donation History'}</h3>
            {isAdmin && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold font-mono">
                {pendingCount} Pending Verification
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            {isAdmin 
              ? 'Assign official Trust tokens, reconcile bank references, verify contributions, and issue 80G receipts.' 
              : 'Your verified contributions and 80G tax exemption receipts.'}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search donor, receipt, token, UTR..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 border border-gray-200 rounded-xl text-xs outline-none bg-white focus:border-orange-500 shadow-2xs"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')} 
                  className="absolute right-2.5 top-2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              onClick={refetch}
              className="p-1.5 border border-gray-200 bg-white hover:bg-gray-50 rounded-xl text-gray-600 cursor-pointer shadow-2xs"
              title="Refresh Donations"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Status Filter Tabs (Admin) */}
      {isAdmin && (
        <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl w-fit text-xs font-medium">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${statusFilter === 'ALL' ? 'bg-white text-gray-900 shadow-2xs font-bold' : 'text-gray-600 hover:text-gray-900'}`}
          >
            All ({donations.length})
          </button>
          <button
            onClick={() => setStatusFilter('PENDING')}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${statusFilter === 'PENDING' ? 'bg-white text-amber-700 shadow-2xs font-bold' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Pending Verification ({pendingCount})
          </button>
          <button
            onClick={() => setStatusFilter('VERIFIED')}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${statusFilter === 'VERIFIED' ? 'bg-white text-emerald-700 shadow-2xs font-bold' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Verified ({verifiedCount})
          </button>
          <button
            onClick={() => setStatusFilter('REJECTED')}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${statusFilter === 'REJECTED' ? 'bg-white text-rose-700 shadow-2xs font-bold' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Rejected
          </button>
        </div>
      )}

      {/* Main Table */}
      <TableScrollSlider targetRef={donationsTableRef} title="Donations & Receipts Table Slider" />
      <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-2xs">
        <div ref={donationsTableRef} className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200/80 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-4 cursor-pointer hover:text-gray-900 select-none" onClick={() => handleSort('receipt_no')}>
                  Receipt No {sorters.field === 'receipt_no' ? (sorters.order === 'asc' ? '▲' : '▼') : ''}
                </th>
                {isAdmin && (
                  <th className="py-2.5 px-4 cursor-pointer hover:text-gray-900 select-none" onClick={() => handleSort('donor_name')}>
                    Donor {sorters.field === 'donor_name' ? (sorters.order === 'asc' ? '▲' : '▼') : ''}
                  </th>
                )}
                {/* Official Token Column (Requested Feature) */}
                {isAdmin && (
                  <th className="py-2.5 px-4 text-orange-950 font-extrabold bg-orange-50/50">
                    Official Token
                  </th>
                )}
                <th className="py-2.5 px-4 cursor-pointer hover:text-gray-900 select-none" onClick={() => handleSort('amount')}>
                  Amount {sorters.field === 'amount' ? (sorters.order === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-4 cursor-pointer hover:text-gray-900 select-none" onClick={() => handleSort('created_at')}>
                  Date {sorters.field === 'created_at' ? (sorters.order === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayedDonations.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 5} className="py-12 text-center text-gray-400 text-xs">
                    No matching donation records found.
                  </td>
                </tr>
              ) : (
                displayedDonations.map((d) => {
                  const isVerified = d.status === 'verified' || d.payment_status === 'COMPLETED' || d.payment_status === 'VERIFIED';
                  const isRejected = d.status === 'rejected' || d.payment_status === 'REJECTED';
                  const isPending = !isVerified && !isRejected;

                  return (
                    <tr key={d.id} className="hover:bg-gray-50/60 transition-colors">
                      {/* Receipt No */}
                      <td className="py-3 px-4 font-mono font-bold text-gray-800">
                        <span>{d.receipt_no || `VA-#${d.id}`}</span>
                        {d.payment_reference && (
                          <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                            Ref: {d.payment_reference}
                          </div>
                        )}
                      </td>

                      {/* Donor */}
                      {isAdmin && (
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900">{d.donor_name || 'Anonymous Donor'}</div>
                          {d.donor_email && (
                            <div className="text-[10px] text-gray-500 truncate max-w-[180px]">
                              {d.donor_email}
                            </div>
                          )}
                          {d.donor_phone && (
                            <div className="text-[10px] text-gray-700 font-mono mt-0.5 flex items-center gap-1">
                              <span>📞</span> <span>{d.donor_phone}</span>
                            </div>
                          )}
                          {d.donor_pan && (
                            <div className="mt-1">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-bold text-[9px] inline-flex items-center gap-1">
                                <span>PAN:</span> <span>{d.donor_pan}</span>
                              </span>
                            </div>
                          )}
                        </td>
                      )}

                      {/* Official Token Column (Direct Inline View & Add) */}
                      {isAdmin && (
                        <td className="py-3 px-4 bg-orange-50/10">
                          {d.payment_token ? (
                            <div className="inline-flex items-center space-x-2 bg-amber-50 hover:bg-amber-100/60 border border-amber-300 px-3 py-1.5 rounded-xl shadow-2xs transition-all">
                              <Tag className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span className="font-mono font-bold text-amber-950 text-xs select-all tracking-wide">
                                {d.payment_token}
                              </span>
                              <button
                                type="button"
                                onClick={() => openTokenModal(d)}
                                className="p-1 text-amber-700 hover:text-amber-900 bg-amber-200/60 hover:bg-amber-200 rounded-md transition-colors ml-1 cursor-pointer flex items-center justify-center"
                                title="Edit Official Token"
                                aria-label="Edit Official Token"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openTokenModal(d)}
                              className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300/80 rounded-lg text-[10px] font-bold inline-flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
                              title="Add Official Trust Voucher / Token"
                            >
                              <Plus className="w-3 h-3 text-amber-600" />
                              <span>+ Add Token</span>
                            </button>
                          )}
                        </td>
                      )}

                      {/* Amount */}
                      <td className="py-3 px-4 font-bold text-gray-950">
                        <span className="inline-flex items-center space-x-1.5">
                          <span>₹{formatINR(d.amount)}</span>
                          {d.amount >= 21000 && <span className="px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-xs">Champion</span>}
                          {d.amount >= 10000 && d.amount < 21000 && <span className="px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-xs">Gold</span>}
                          {d.amount >= 5000 && d.amount < 10000 && <span className="px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase bg-gradient-to-r from-gray-300 to-gray-400 text-white shadow-xs">Silver</span>}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{formatDate(d.created_at)}</td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {isVerified ? (
                          <div className="space-y-0.5">
                            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center space-x-1 bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              <span>Auto-Verified ✓</span>
                            </span>
                            {d.receipt_80g_no && (
                              <div className="text-[9px] font-mono text-emerald-700 font-bold" title="80G Receipt">
                                {d.receipt_80g_no}
                              </div>
                            )}
                            {d.razorpay_payment_id && (
                              <div className="text-[9px] font-mono text-gray-500 truncate max-w-[140px]" title={d.razorpay_payment_id}>
                                ID: {d.razorpay_payment_id}
                              </div>
                            )}
                          </div>
                        ) : isRejected ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1 bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            <span>Rejected</span>
                          </span>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1 bg-amber-50 text-amber-800 border border-amber-300">
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>Awaiting Payment</span>
                            </span>
                            {d.razorpay_order_id && (
                              <div className="text-[9px] font-mono text-gray-400 truncate max-w-[140px]" title={d.razorpay_order_id}>
                                Order: {d.razorpay_order_id}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        {isAdmin && isPending && (
                          <>
                            <button
                              onClick={() => openVerifyModal(d)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[10px] cursor-pointer inline-flex items-center space-x-1 shadow-2xs"
                              title="Verify Donation & Issue 80G Receipt"
                            >
                              <Check className="w-3 h-3" />
                              <span>Verify</span>
                            </button>
                            <button
                              onClick={() => openRejectModal(d)}
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold text-[10px] cursor-pointer inline-flex items-center space-x-1"
                              title="Reject Donation"
                            >
                              <X className="w-3 h-3" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        {isAdmin && (
                          <button
                            onClick={() => openEditModal(d)}
                            className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg cursor-pointer inline-block transition-colors"
                            title="Manual Edit Donation Details"
                          >
                            <FileSignature className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => generatePDF(d)}
                          className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg cursor-pointer inline-block transition-colors"
                          title="Download 80G Official Receipt PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > 0 && (
          <div className="bg-gray-50/50 border-t border-gray-200/80 px-4 py-2.5 flex items-center justify-between text-[11px] text-gray-500">
            <div className="flex items-center space-x-2">
              <span>Show</span>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setCurrent(1); }}
                className="bg-white border rounded px-1.5 py-0.5 outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <span>entries</span>
            </div>

            <div className="flex items-center space-x-3">
              <span>Page <strong>{current}</strong> of <strong>{Math.ceil(total / pageSize) || 1}</strong></span>
              <div className="flex space-x-1">
                <button
                  onClick={() => setCurrent(prev => Math.max(prev - 1, 1))}
                  disabled={current === 1}
                  className="px-2 py-0.5 border bg-white rounded disabled:opacity-40 hover:bg-gray-50 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  onClick={() => setCurrent(prev => Math.min(prev + 1, Math.ceil(total / pageSize) || 1))}
                  disabled={current >= (Math.ceil(total / pageSize) || 1)}
                  className="px-2 py-0.5 border bg-white rounded disabled:opacity-40 hover:bg-gray-50 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* QUICK OFFICIAL TOKEN MODAL */}
      {tokenModalData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <Tag className="w-4 h-4 text-orange-600" />
                <span>Assign Official Trust Token</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setTokenModalData(null)} 
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-orange-50/60 rounded-xl border border-orange-100 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Receipt No:</span>
                <span className="font-mono font-bold text-gray-900">{tokenModalData.donation.receipt_no || `VA-#${tokenModalData.donation.id}`}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Donor Name:</span>
                <span className="font-semibold text-gray-900">{tokenModalData.donation.donor_name || 'Anonymous'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Amount:</span>
                <span className="font-bold text-orange-950">₹{formatINR(tokenModalData.donation.amount)}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-gray-700">Official Trust Voucher / Token *</label>
                <button
                  type="button"
                  onClick={() => setTokenModalData({ ...tokenModalData, token: `SBMS-TR-${Date.now().toString().slice(-6)}` })}
                  className="text-[10px] text-orange-600 font-bold hover:underline cursor-pointer"
                >
                  Generate Token
                </button>
              </div>
              <input
                type="text"
                autoFocus
                placeholder="e.g. SBMS-TR-948271"
                value={tokenModalData.token}
                onChange={(e) => setTokenModalData({ ...tokenModalData, token: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-mono font-bold outline-none focus:border-orange-500"
              />
              <p className="text-[10px] text-gray-400 mt-1">
                Official token is printed on the verified 80G tax receipt and used by donors for public verification.
              </p>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setTokenModalData(null)}
                className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveQuickToken}
                disabled={isSavingToken || !tokenModalData.token.trim()}
                className="px-5 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold hover:bg-orange-700 disabled:opacity-50 cursor-pointer shadow-md shadow-orange-600/20"
              >
                {isSavingToken ? 'Saving...' : 'Save Official Token'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VERIFICATION CONFIRMATION MODAL */}
      {verifyingDonation && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Verify Donation & Issue 80G Receipt</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setVerifyingDonation(null)} 
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-600">Donor:</span>
                <span className="font-bold text-gray-900">{verifyingDonation.donor_name || 'Anonymous'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Amount:</span>
                <span className="font-extrabold text-emerald-800">₹{formatINR(verifyingDonation.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Receipt No:</span>
                <span className="font-mono text-gray-800">{verifyingDonation.receipt_no || `VA-#${verifyingDonation.id}`}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Official Trust Voucher / Token *</label>
                <input
                  type="text"
                  value={verifyToken}
                  onChange={(e) => setVerifyToken(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-mono font-bold outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Bank UTR / Transaction Reference</label>
                <input
                  type="text"
                  value={verifyRef}
                  onChange={(e) => setVerifyRef(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-mono outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Verification Note</label>
                <input
                  type="text"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setVerifyingDonation(null)}
                className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVerify}
                disabled={isVerifying}
                className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer shadow-md shadow-emerald-600/20"
              >
                {isVerifying ? 'Verifying...' : 'Confirm Verification & Issue Receipt'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT CONFIRMATION MODAL */}
      {rejectingDonation && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <XCircle className="w-4 h-4 text-rose-600" />
                <span>Reject Donation Record</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setRejectingDonation(null)} 
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Reason for Rejection *</label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setRejectingDonation(null)}
                className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={isRejecting}
                className="px-5 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 disabled:opacity-50 cursor-pointer shadow-md shadow-rose-600/20"
              >
                {isRejecting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL MANUAL EDIT DETAILS MODAL */}
      {editingDonation && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-gray-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <FileSignature className="w-4 h-4 text-orange-600" />
                <span>Manual Edit Donation Details</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setEditingDonation(null)} 
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveManualEdit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Donor Name *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.donor_name}
                    onChange={(e) => setEditFormData({ ...editFormData, donor_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Contribution Amount (₹) *</label>
                  <input
                    type="number"
                    min="10"
                    max="10000000"
                    onKeyDown={(e) => { if (["-", "+", "e", "E"].includes(e.key)) e.preventDefault(); }}
                    required
                    value={editFormData.amount}
                    onChange={(e) => setEditFormData({ ...editFormData, amount: e.target.value.replace(/[^0-9.]/g, "") })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-bold outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Donor Email</label>
                  <input
                    type="email"
                    value={editFormData.donor_email}
                    onChange={(e) => setEditFormData({ ...editFormData, donor_email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Donor Phone</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={editFormData.donor_phone}
                    onChange={(e) => setEditFormData({ ...editFormData, donor_phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Official Trust Token</label>
                  <input
                    type="text"
                    value={editFormData.payment_token}
                    onChange={(e) => setEditFormData({ ...editFormData, payment_token: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-mono font-bold outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Bank Reference / UTR</label>
                  <input
                    type="text"
                    value={editFormData.payment_reference}
                    onChange={(e) => setEditFormData({ ...editFormData, payment_reference: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-mono outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Payment Status</label>
                  <select
                    value={editFormData.payment_status}
                    onChange={(e) => setEditFormData({ ...editFormData, payment_status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-bold outline-none bg-white focus:border-orange-500"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="VERIFIED">VERIFIED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Seva Category / Message</label>
                  <input
                    type="text"
                    value={editFormData.message}
                    onChange={(e) => setEditFormData({ ...editFormData, message: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Internal Verification Note</label>
                <input
                  type="text"
                  value={editFormData.verification_note}
                  onChange={(e) => setEditFormData({ ...editFormData, verification_note: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingDonation(null)}
                  className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingDetails}
                  className="px-5 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold hover:bg-orange-700 disabled:opacity-50 cursor-pointer shadow-md shadow-orange-600/20"
                >
                  {isUpdatingDetails ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Management: Campus Location Auto-Suggest & Map Pin Picker Component ────────
function CampusLocationMapPicker({ 
  value = { name: "", address: "", beds: "", phone: "", email: "", lat: 18.575806, lng: 73.744111, plus_code: "" },
  onChange,
  showToast
}) {
  const [query, setQuery] = useState("");
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [layerType, setLayerType] = useState("street"); // "street" | "satellite" | "embed"
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [mapPinnedCoords, setMapPinnedCoords] = useState({ 
    lat: value.lat || 18.575806, 
    lng: value.lng || 73.744111 
  });

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const tileLayerRef = useRef(null);

  // Initialize Leaflet map
  useEffect(() => {
    if (layerType === "embed") return;
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.invalidateSize();
      return;
    }

    const initLat = value.lat || 18.575806;
    const initLng = value.lng || 73.744111;

    const map = L.map(mapContainerRef.current, {
      center: [initLat, initLng],
      zoom: 16,
      scrollWheelZoom: false,
    });

    // Primary: Google Maps Roadmap tiles (100% Free, NO API Keys, Zero Watermarks, Ultra Detailed in India)
    const tileLayer = L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
      maxZoom: 20,
      attribution: "Map data &copy; Google"
    });
    tileLayer.on("tileerror", function(error, tile) {
      tile.src = `https://a.tile.openstreetmap.fr/osmfr/${error.coords.z}/${error.coords.x}/${error.coords.y}.png`;
    });
    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;

    const customIcon = L.divIcon({
      className: "custom-dashboard-pin",
      html: `
        <div style="
          width: 38px; height: 38px; background: #ea580c; border: 3px solid white;
          border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
          box-shadow: 0 4px 14px rgba(234, 88, 12, 0.45); display: flex; align-items: center; justify-content: center;
          cursor: grab;
        ">
          <span style="transform: rotate(45deg); font-size: 18px; line-height: 1;">📍</span>
        </div>
      `,
      iconSize: [38, 38],
      iconAnchor: [19, 38],
    });

    const marker = L.marker([initLat, initLng], { icon: customIcon, draggable: true }).addTo(map);

    const doReverseGeocode = async (newLat, newLng) => {
      try {
        const rev = await locationsApi.reverseGeocode(newLat, newLng);
        if (rev && rev.address) {
          onChange({
            ...value,
            lat: newLat,
            lng: newLng,
            address: rev.address,
            plus_code: rev.plusCode || `${newLat.toFixed(4)}, ${newLng.toFixed(4)}`
          });
          setQuery(rev.address.split(",").slice(0, 2).join(", "));
          showToast?.(`📍 Auto-detected address: ${rev.address.split(",")[0]}`, "success");
          return;
        }
      } catch (e) {}
      onChange({ ...value, lat: newLat, lng: newLng });
      showToast?.(`Map pin updated to: ${newLat}, ${newLng}`, "info");
    };

    marker.on("dragend", (e) => {
      const { lat, lng } = e.target.getLatLng();
      const newLat = Number(lat.toFixed(6));
      const newLng = Number(lng.toFixed(6));
      setMapPinnedCoords({ lat: newLat, lng: newLng });
      doReverseGeocode(newLat, newLng);
    });

    map.on("click", (e) => {
      const { lat, lng } = e.latlng;
      const newLat = Number(lat.toFixed(6));
      const newLng = Number(lng.toFixed(6));
      marker.setLatLng([newLat, newLng]);
      setMapPinnedCoords({ lat: newLat, lng: newLng });
      doReverseGeocode(newLat, newLng);
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;

    const timer = setTimeout(() => {
      if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
    }, 250);

    return () => {
      clearTimeout(timer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, [layerType]);

  // Switch tile layer between Google Street and Google Satellite
  useEffect(() => {
    if (!mapInstanceRef.current || layerType === "embed") return;
    if (tileLayerRef.current) {
      mapInstanceRef.current.removeLayer(tileLayerRef.current);
    }
    const url = layerType === "satellite"
      ? "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
      : "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}";

    const newLayer = L.tileLayer(url, {
      maxZoom: 20,
      attribution: layerType === "satellite" ? "Imagery &copy; Google" : "Map data &copy; Google"
    });
    newLayer.addTo(mapInstanceRef.current);
    tileLayerRef.current = newLayer;
  }, [layerType]);

  // Update marker position when value coordinates change externally
  useEffect(() => {
    if (value.lat && value.lng && mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLatLng([value.lat, value.lng]);
      mapInstanceRef.current.panTo([value.lat, value.lng]);
      setMapPinnedCoords({ lat: value.lat, lng: value.lng });
    }
  }, [value.lat, value.lng]);

  // Debounced address / landmark suggestion
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingSuggest(true);
      try {
        const res = await locationsApi.suggest(query.trim());
        setSuggestions(res.suggestions || []);
        setShowDropdown(true);
      } catch (err) {
        console.error("Suggest error:", err);
      } finally {
        setLoadingSuggest(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelectSuggestion = (s) => {
    setShowDropdown(false);
    setQuery(s.name);
    const updated = {
      ...value,
      name: s.name,
      address: s.address,
      beds: s.beds || value.beds,
      lat: s.lat,
      lng: s.lng,
      plus_code: s.plusCode
    };
    onChange(updated);
    setMapPinnedCoords({ lat: s.lat, lng: s.lng });
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([s.lat, s.lng], 16, { duration: 1.2 });
      if (markerRef.current) markerRef.current.setLatLng([s.lat, s.lng]);
    }
    showToast?.(`Auto-filled location: ${s.name} with verified coordinates!`, "success");
  };

  const handleGpsCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast?.("Geolocation is not supported by your browser.", "error");
      return;
    }
    setLoadingSuggest(true);
    showToast?.("Acquiring device GPS coordinates...", "info");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = pos.coords.accuracy || 0;
        const isDesktopIp = accuracy > 1500;

        setMapPinnedCoords({ lat, lng });
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 16, { duration: 1.2 });
          if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
        }
        try {
          const rev = await locationsApi.reverseGeocode(lat, lng);
          if (rev && rev.address) {
            onChange({
              ...value,
              name: value.name || rev.name || "Current Location",
              address: rev.address,
              lat,
              lng,
              plus_code: rev.plusCode
            });
            setQuery(rev.address);
            if (isDesktopIp) {
              showToast?.("📍 Detected WiFi area node. For exact building, drag pin or paste Google Maps coordinates!", "info");
            } else {
              showToast?.(`📍 Live GPS detected: ${rev.address.split(",")[0]}!`, "success");
            }
          }
        } catch (e) {
          onChange({ ...value, lat, lng });
          showToast?.(`📍 Placed pin at GPS: ${lat}, ${lng}`, "info");
        } finally {
          setLoadingSuggest(false);
        }
      },
      (err) => {
        setLoadingSuggest(false);
        showToast?.("Device GPS error: " + err.message, "error");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleAutoDetect = async () => {
    const term = query || value.name || value.address;
    if (!term || term.trim().length < 2) {
      showToast?.("Please type a campus name, landmark, or coordinates in the search box.", "info");
      return;
    }
    setLoadingSuggest(true);
    try {
      const res = await locationsApi.suggest(term.trim());
      if (res.suggestions && res.suggestions.length > 0) {
        handleSelectSuggestion(res.suggestions[0]);
      } else {
        const fallbackName = term.trim();
        const fallbackAddress = `${term.trim()}, Maharashtra, India`;
        const fallbackLat = value.lat || 18.575806;
        const fallbackLng = value.lng || 73.744111;
        const updated = {
          ...value,
          name: value.name || fallbackName,
          address: value.address || fallbackAddress,
          lat: fallbackLat,
          lng: fallbackLng,
          plus_code: `${fallbackLat.toFixed(4)}, ${fallbackLng.toFixed(4)}`
        };
        onChange(updated);
        setMapPinnedCoords({ lat: fallbackLat, lng: fallbackLng });
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([fallbackLat, fallbackLng], 16, { duration: 1.2 });
          if (markerRef.current) markerRef.current.setLatLng([fallbackLat, fallbackLng]);
        }
        showToast?.(`Pinned on map for "${fallbackName}". Drag the pin to adjust!`, "info");
      }
    } catch (err) {
      showToast?.("Location lookup error: " + err.message, "error");
    } finally {
      setLoadingSuggest(false);
    }
  };

  const handleManualCoordChange = (latVal, lngVal) => {
    const pLat = parseFloat(latVal);
    const pLng = parseFloat(lngVal);
    if (!isNaN(pLat) && !isNaN(pLng)) {
      setMapPinnedCoords({ lat: pLat, lng: pLng });
      onChange({ ...value, lat: pLat, lng: pLng });
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([pLat, pLng], 16, { duration: 0.8 });
        if (markerRef.current) markerRef.current.setLatLng([pLat, pLng]);
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start bg-orange-50/20 p-3.5 rounded-2xl border border-orange-100">
      {/* Left Column: Search, Suggestions & GPS Controls */}
      <div className="lg:col-span-5 space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold text-gray-700 flex items-center space-x-1">
            <Search className="w-3.5 h-3.5 text-orange-600" />
            <span>Search & Auto-Suggest</span>
          </label>
          <button
            type="button"
            onClick={() => setShowManualCoords(!showManualCoords)}
            className="text-[10px] text-orange-600 hover:underline font-bold cursor-pointer"
          >
            {showManualCoords ? "Hide Coordinates" : "📐 Edit Coordinates"}
          </button>
        </div>

        {/* Search Input Box */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search landmark, colony, or paste coordinates..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAutoDetect();
              }
            }}
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-orange-500 bg-white shadow-2xs font-medium"
          />
          {loadingSuggest ? (
            <RefreshCw className="w-3.5 h-3.5 text-orange-500 animate-spin absolute right-2.5 top-2.5 pointer-events-none" />
          ) : query ? (
            <button
              type="button"
              onClick={() => { setQuery(""); setSuggestions([]); }}
              className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleAutoDetect}
            disabled={loadingSuggest}
            className="flex-1 py-1.5 px-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
            title="Search landmark and auto-place pin"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{loadingSuggest ? "Searching..." : "Auto-Detect & Pin"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLocationModal(true)}
            disabled={loadingSuggest}
            className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs shrink-0"
            title="Use device GPS sensor to detect current live location"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Use My GPS</span>
          </button>
        </div>

        {/* Manual Coordinate Inputs */}
        {showManualCoords && (
          <div className="p-2.5 bg-white rounded-xl border border-orange-200 text-xs space-y-1.5 shadow-xs">
            <span className="font-bold text-gray-700 block text-[11px]">Exact GPS Coordinates:</span>
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <span className="text-[10px] text-gray-500 font-mono">Lat:</span>
                <input
                  type="number"
                  step="0.000001"
                  value={mapPinnedCoords.lat}
                  onChange={(e) => handleManualCoordChange(e.target.value, mapPinnedCoords.lng)}
                  className="w-full px-2 py-1 bg-gray-50 border border-gray-300 rounded-md font-mono text-[11px] outline-none focus:border-orange-500"
                />
              </div>
              <div className="flex-1">
                <span className="text-[10px] text-gray-500 font-mono">Lng:</span>
                <input
                  type="number"
                  step="0.000001"
                  value={mapPinnedCoords.lng}
                  onChange={(e) => handleManualCoordChange(mapPinnedCoords.lat, e.target.value)}
                  className="w-full px-2 py-1 bg-gray-50 border border-gray-300 rounded-md font-mono text-[11px] outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Separate Non-overlapping Suggestions List */}
        {suggestions.length > 0 && (
          <div className="rounded-xl border border-orange-200/90 bg-white shadow-xs divide-y divide-gray-100 max-h-56 overflow-y-auto">
            <div className="px-3 py-1.5 bg-orange-50/80 text-[10px] font-bold text-orange-950 flex items-center justify-between">
              <span>Suggestions ({suggestions.length})</span>
              <span className="text-[9px] text-gray-500 font-normal">Click to pin on map</span>
            </div>
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectSuggestion(s)}
                className="w-full text-left p-2.5 hover:bg-orange-50/80 transition-colors flex items-start space-x-2 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[11px] text-gray-900 flex items-center justify-between">
                    <span className="truncate">{s.name}</span>
                    <span className="text-[9px] px-1 py-0.2 rounded bg-orange-100 text-orange-800 font-mono font-bold shrink-0 ml-1">
                      {s.lat.toFixed(4)}, {s.lng.toFixed(4)}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-500 line-clamp-1 mt-0.5">{s.address}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {!loadingSuggest && suggestions.length === 0 && query.trim().length >= 2 && (
          <div className="p-2.5 bg-white rounded-xl border border-orange-200/80 text-xs shadow-xs">
            <p className="text-gray-500 text-[10px] mb-1">No exact registry match for "{query}"</p>
            <button
              type="button"
              onClick={handleAutoDetect}
              className="w-full text-left font-bold text-orange-700 hover:text-orange-800 flex items-center gap-1.5 cursor-pointer text-[11px]"
            >
              <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
              <span>Use "{query}" & pin on map (drag to adjust)</span>
            </button>
          </div>
        )}
      </div>

      {/* Right Column: Live Interactive Map */}
      <div className="lg:col-span-7 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-gray-500 font-medium">
          <span className="flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-orange-500" />
            <span className="text-[11px] font-bold text-gray-700">Live Map View</span>
          </span>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-[10px] font-bold shadow-2xs">
              <button
                type="button"
                onClick={() => setLayerType("street")}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${layerType === "street" ? "bg-orange-50 text-orange-600 font-extrabold" : "text-gray-500 hover:text-gray-900"}`}
              >
                🗺️ Street
              </button>
              <button
                type="button"
                onClick={() => setLayerType("satellite")}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${layerType === "satellite" ? "bg-orange-50 text-orange-600 font-extrabold" : "text-gray-500 hover:text-gray-900"}`}
              >
                🛰️ Satellite
              </button>
              <button
                type="button"
                onClick={() => setLayerType("embed")}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${layerType === "embed" ? "bg-orange-50 text-orange-600 font-extrabold" : "text-gray-500 hover:text-gray-900"}`}
              >
                🖼️ Embed
              </button>
            </div>
            <span className="font-mono text-[10px] font-bold text-orange-950 bg-orange-100 px-2 py-0.5 rounded-md">
              📍 {mapPinnedCoords.lat.toFixed(4)}° N, {mapPinnedCoords.lng.toFixed(4)}° E
            </span>
          </div>
        </div>

        {/* Map View Box */}
        <div className="relative rounded-2xl overflow-hidden border border-orange-200/80 shadow-inner bg-gray-100">
          {layerType === "embed" ? (
            <iframe
              title="Campus Google Map Embed"
              width="100%"
              height="280"
              className="border-0 w-full"
              loading="lazy"
              src={`https://maps.google.com/maps?q=${mapPinnedCoords.lat},${mapPinnedCoords.lng}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
            />
          ) : (
            <div ref={mapContainerRef} className="h-70 w-full" style={{ zIndex: 1 }} />
          )}
          
          <div className="absolute bottom-2 left-2 z-[1000] bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-lg text-[9px] font-bold text-gray-700 shadow-sm border border-gray-200 flex items-center space-x-1.5 pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Drag pin or click map to reposition</span>
          </div>

          <a
            href={`https://www.google.com/maps?q=${mapPinnedCoords.lat},${mapPinnedCoords.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-2 right-2 z-[1000] bg-white/95 hover:bg-white text-gray-800 hover:text-orange-600 text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm border border-gray-200 flex items-center space-x-1 transition-colors"
          >
            <span>Google Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}

// ── Management: Locations Tab (With Auto-Suggest & Map Positioning) ─────────────
function LocationsTab({ showToast }) {
  const {
    tableQueryResult: { data: locations, loading, refetch },
    current,
    setCurrent,
    pageSize,
    setPageSize,
    total,
    sorters,
    setSorters,
  } = useTable({
    resource: 'locations',
    fetchFn: locationsApi.getAll,
    initialPageSize: 10,
  });

  const [newLoc, setNewLoc] = useState({ 
    name: '', 
    address: '', 
    phone: '', 
    email: '', 
    beds: '',
    lat: 18.864812,
    lng: 73.613672,
    plus_code: ''
  });
  const [editingLoc, setEditingLoc] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newLoc.name || !newLoc.address) {
      showToast?.('Please specify Campus Name and Address.', 'info');
      return;
    }
    setIsAdding(true);
    try {
      await locationsApi.create({
        name: newLoc.name.trim(),
        address: newLoc.address.trim(),
        phone: (newLoc.phone || '').trim(),
        email: (newLoc.email || '').trim(),
        beds: (newLoc.beds || '').trim(),
        lat: newLoc.lat,
        lng: newLoc.lng,
        plus_code: newLoc.plus_code || ''
      });
      setNewLoc({ 
        name: '', 
        address: '', 
        phone: '', 
        email: '', 
        beds: '',
        lat: 18.864812,
        lng: 73.613672,
        plus_code: ''
      });
      refetch();
      showToast?.('Campus location added successfully with verified coordinates!', 'success');
    } catch (err) {
      showToast?.(err.message || 'Error adding campus location', 'error');
    } finally {
      setIsAdding(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingLoc || !editingLoc.name || !editingLoc.address) return;
    setIsUpdating(true);
    try {
      await locationsApi.update(editingLoc.id, {
        name: editingLoc.name.trim(),
        address: editingLoc.address.trim(),
        phone: (editingLoc.phone || '').trim(),
        email: (editingLoc.email || '').trim(),
        beds: (editingLoc.beds || '').trim(),
        lat: editingLoc.lat,
        lng: editingLoc.lng,
        plus_code: editingLoc.plus_code || '',
        facilities: typeof editingLoc.facilities === 'string' 
          ? editingLoc.facilities.split(',').map(s => s.trim()).filter(Boolean)
          : editingLoc.facilities
      });
      showToast?.('Campus location details and coordinates updated successfully!', 'success');
      setEditingLoc(null);
      refetch();
    } catch (err) {
      showToast?.(err.message || 'Error updating campus location', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete campus location? This will remove it from the map and website.')) return;
    try {
      await locationsApi.delete(id);
      refetch();
      showToast?.('Location removed.', 'info');
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  if (loading) return <div className="text-center py-12 text-gray-400 text-xs font-medium">Loading location branches...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-2 border-b border-gray-100">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Verified Campus Locations</h3>
          <p className="text-xs text-gray-500 mt-0.5">Manage official ashram campuses, coordinates, beds, and contact details.</p>
        </div>
      </div>

      {/* Manual Edit Modal with Auto-Suggest & Map */}
      {editingLoc && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <FileSignature className="w-4 h-4 text-orange-600" />
                <span>Edit Campus Location Details</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setEditingLoc(null)} 
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              {/* Map & Auto-Suggest Component */}
              <CampusLocationMapPicker
                value={editingLoc}
                onChange={(updated) => setEditingLoc(updated)}
                showToast={showToast}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Campus Name *</label>
                  <input
                    type="text"
                    required
                    value={editingLoc.name}
                    onChange={e => setEditingLoc({ ...editingLoc, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Capacity / Bed Summary</label>
                  <input
                    type="text"
                    value={editingLoc.beds || ''}
                    onChange={e => setEditingLoc({ ...editingLoc, beds: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Full Address & Plus Code *</label>
                <textarea
                  rows={2}
                  required
                  value={editingLoc.address}
                  onChange={e => setEditingLoc({ ...editingLoc, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Helpline Phone</label>
                  <input
                    type="text"
                    value={editingLoc.phone || ''}
                    onChange={e => setEditingLoc({ ...editingLoc, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Official Email</label>
                  <input
                    type="email"
                    value={editingLoc.email || ''}
                    onChange={e => setEditingLoc({ ...editingLoc, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingLoc(null)}
                  className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold hover:bg-orange-700 disabled:opacity-50 cursor-pointer shadow-md shadow-orange-600/20"
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Campus Form with Auto-Suggest & Map */}
      <form onSubmit={handleAdd} className="p-4 sm:p-5 rounded-2xl bg-gray-50/90 border border-gray-200/80 space-y-4 shadow-2xs">
        <h4 className="font-bold text-xs text-gray-900 flex items-center space-x-1.5">
          <Plus className="w-4 h-4 text-orange-500" />
          <span>Add New Ashram Campus</span>
        </h4>

        {/* Location Auto-suggest & Map Component */}
        <CampusLocationMapPicker
          value={newLoc}
          onChange={(updated) => setNewLoc(updated)}
          showToast={showToast}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={newLoc.name}
            onChange={e => setNewLoc({ ...newLoc, name: e.target.value })}
            placeholder="Campus Name *"
            required
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-orange-500 bg-white font-medium"
          />
          <input
            value={newLoc.beds}
            onChange={e => setNewLoc({ ...newLoc, beds: e.target.value })}
            placeholder="Bed Capacity (e.g. 40 Beds / 80+ Elders)"
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-orange-500 bg-white font-medium"
          />
          <input
            value={newLoc.address}
            onChange={e => setNewLoc({ ...newLoc, address: e.target.value })}
            placeholder="Full Address & Plus Code *"
            required
            className="col-span-1 sm:col-span-2 px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-orange-500 bg-white font-medium"
          />
          <input
            value={newLoc.phone}
            onChange={e => setNewLoc({ ...newLoc, phone: e.target.value })}
            placeholder="Phone Helpline (e.g. 7745070544)"
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-orange-500 bg-white"
          />
          <input
            type="email"
            value={newLoc.email}
            onChange={e => setNewLoc({ ...newLoc, email: e.target.value })}
            placeholder="Email (e.g. sbms2106@gmail.com)"
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-orange-500 bg-white"
          />
        </div>

        <button 
          type="submit" 
          disabled={isAdding}
          className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-orange-600/20 disabled:opacity-50 transition-all flex items-center space-x-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isAdding ? 'Adding Campus...' : 'Add Campus'}</span>
        </button>
      </form>

      {/* Locations Table */}
      <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-2xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-200/80 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
              <th className="py-2.5 px-4">Campus Name</th>
              <th className="py-2.5 px-4">Capacity</th>
              <th className="py-2.5 px-4">Address</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {locations.length === 0 ? (
              <tr><td colSpan={4} className="py-8 text-center text-gray-400">No campuses configured.</td></tr>
            ) : (
              locations.map(loc => (
                <tr key={loc.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="py-3 px-4 font-bold text-gray-900">
                    <div>{loc.name}</div>
                    {loc.plus_code && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-orange-100 text-orange-800 font-mono font-bold">
                        {loc.plus_code}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-gray-600 font-medium">{loc.beds || 'N/A'}</td>
                  <td className="py-3 px-4 text-gray-500 max-w-xs truncate">{loc.address}</td>
                  <td className="py-3 px-4 text-right space-x-1">
                    <button 
                      onClick={() => setEditingLoc({ 
                        ...loc, 
                        facilities: Array.isArray(loc.facilities) ? loc.facilities.join(', ') : (loc.facilities || ''),
                        lat: loc.lat || (loc.name && loc.name.includes('ANANDHAM') ? 18.864812 : 18.645788),
                        lng: loc.lng || (loc.name && loc.name.includes('ANANDHAM') ? 73.613672 : 73.763953),
                      })} 
                      className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors"
                      title="Manual Edit Details"
                    >
                      <FileSignature className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => handleDelete(loc.id)} 
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                      title="Delete Campus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Content: Audit & Security Logs Tab & Security Logs Tab ─────────────────────────────────────────
function AuditLogsTab({ showToast }) {
  const auditTableRef = useRef(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    authApi.getAuditLogs()
      .then(d => { setLogs(d.logs || []); setLoading(false); })
      .catch(err => { console.error('AuditLogs fetch failed:', err); setLoading(false); });
  }, []);

  const handleDownloadBackup = async () => {
    try {
      showToast?.('Preparing database snapshot...', 'info');
      const blob = await authApi.downloadDbBackup();
      saveAs(blob, 'vriddhanand_db_backup.sqlite');
      showToast?.('Database backup downloaded!', 'success');
    } catch (err) {
      showToast?.(err.message || 'Failed to download DB backup', 'error');
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesAction = actionFilter === 'all' || log.action?.toLowerCase() === actionFilter.toLowerCase();
    const term = searchTerm.toLowerCase();
    const matchesSearch = !term ||
      log.details?.toLowerCase().includes(term) ||
      log.user_name?.toLowerCase().includes(term) ||
      log.entity_type?.toLowerCase().includes(term) ||
      log.ip_address?.includes(term);
    return matchesAction && matchesSearch;
  });

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading) return <div className="text-center py-12 text-gray-400 text-xs font-medium">Loading audit logs...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
            <Shield className="w-4 h-4 text-orange-500" />
            <span>Security & Audit Trail</span>
          </h2>
          <p className="text-xs text-gray-500">Real-time trace of administrative actions, approvals, and system logs.</p>
        </div>

        <div className="flex items-center space-x-2 flex-wrap gap-y-2">
          <button
            onClick={handleDownloadBackup}
            className="px-3 py-1.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download DB Backup</span>
          </button>
          <input
            type="text"
            placeholder="Search details..."
            value={searchTerm}
            onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs outline-none bg-white focus:border-orange-500"
          />
        </div>
      </div>

      <TableScrollSlider targetRef={auditTableRef} title="Security & Audit Trail Slider" />
      <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden">
        <div ref={auditTableRef} className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead className="bg-gray-50/80 text-gray-500 font-bold border-b border-gray-200/80 text-[10px] uppercase">
            <tr>
              <th className="p-2.5 px-3">ID</th>
              <th className="p-2.5 px-3">Action</th>
              <th className="p-2.5 px-3">Entity</th>
              <th className="p-2.5 px-3">Admin</th>
              <th className="p-2.5 px-3">Details</th>
              <th className="p-2.5 px-3">IP</th>
              <th className="p-2.5 px-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedLogs.map(log => (
              <tr key={log.id} className="hover:bg-gray-50/60">
                <td className="p-2.5 px-3 font-mono text-gray-500">#{log.id}</td>
                <td className="p-2.5 px-3">
                  <span className={`px-2 py-0.5 rounded font-bold uppercase text-[9px] ${
                    log.action === 'approve' ? 'bg-emerald-50 text-emerald-700' :
                    log.action === 'delete' ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700'
                  }`}>
                    {log.action}
                  </span>
                </td>
                <td className="p-2.5 px-3 font-semibold text-gray-800">{log.entity_type}</td>
                <td className="p-2.5 px-3">
                  <div className="font-semibold text-gray-900">{log.user_name || 'Admin'}</div>
                </td>
                <td className="p-2.5 px-3 text-gray-600 max-w-xs truncate">{log.details}</td>
                <td className="p-2.5 px-3 font-mono text-gray-400">{log.ip_address || '127.0.0.1'}</td>
                <td className="p-2.5 px-3 text-gray-500">{formatDate(log.created_at)}</td>
              </tr>
            ))}
            {paginatedLogs.length === 0 && (
              <tr><td colSpan="7" className="p-8 text-center text-gray-400">No logs found.</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}

// ── Management: Volunteers Tab ─────────────────────────────────────────────────
function VolunteersTab({ showToast }) {
  const {
    tableQueryResult: { data: volunteers, loading, refetch },
    setFilters,
  } = useTable({
    resource: "volunteers",
    fetchFn: volunteerApi.getAll,
    initialPageSize: 10,
  });

  const tableRef = useRef(null);
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingVolunteer, setEditingVolunteer] = useState(null);
  const [deletingVolunteer, setDeletingVolunteer] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    age: "",
    occupation: "",
    skills: "",
    availability: "weekends",
    status: "pending",
    reason: ""
  });

  const toggleExpand = (id) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOpenAdd = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      age: "",
      occupation: "",
      skills: "",
      availability: "weekends",
      status: "pending",
      reason: ""
    });
    setIsAddOpen(true);
  };

  const handleOpenEdit = (v) => {
    setEditingVolunteer(v);
    setFormData({
      name: v.name || "",
      email: v.email || "",
      phone: v.phone || "",
      age: v.age || "",
      occupation: v.occupation || "",
      skills: v.skills || "",
      availability: v.availability || "weekends",
      status: v.status || "pending",
      reason: v.reason || ""
    });
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      showToast?.("Name, email, and phone are required.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await volunteerApi.create(formData);
      showToast?.(`Volunteer application for ${formData.name} added!`, "success");
      setIsAddOpen(false);
      refetch?.();
    } catch (err) {
      showToast?.(err.message || "Failed to add volunteer", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingVolunteer) return;
    setSubmitting(true);
    try {
      await volunteerApi.update(editingVolunteer.id, formData);
      showToast?.(`Volunteer application #${editingVolunteer.id} updated!`, "success");
      setEditingVolunteer(null);
      refetch?.();
    } catch (err) {
      showToast?.(err.message || "Failed to update volunteer", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingVolunteer) return;
    const vToDelete = deletingVolunteer;
    setDeletingVolunteer(null);
    showToast?.(`Volunteer application for ${vToDelete.name} deleted.`, "info");
    try {
      await volunteerApi.delete(vToDelete.id);
      refetch?.();
    } catch (err) {
      showToast?.(err.message || "Failed to delete volunteer", "error");
      refetch?.();
    }
  };

  if (loading) return <div className="text-center py-12 text-gray-400 text-xs font-medium">Loading volunteer records...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Volunteer Network Applications</h3>
          <p className="text-xs text-gray-500">Review applications, skills, availability, and update active status.</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Search volunteer..."
            onChange={e => setFilters([{ field: "name", value: e.target.value }])}
            className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs outline-none bg-white focus:border-orange-500 w-full sm:w-60 shadow-2xs"
          />
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs cursor-pointer shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Volunteer</span>
          </button>
        </div>
      </div>

      {/* Top Synchronized Horizontal Slider */}
      <TableScrollSlider targetRef={tableRef} title="Volunteer Applications Slider" />

      <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-2xs">
        <div ref={tableRef} className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[760px]">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200/80 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-4">Volunteer</th>
                <th className="py-2.5 px-4">Contact Info</th>
                <th className="py-2.5 px-4">Skills</th>
                <th className="py-2.5 px-4">Availability</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {volunteers.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-gray-400">No volunteers found.</td></tr>
              ) : (
                volunteers.map(v => {
                  const isExpanded = expandedIds.has(v.id);
                  const statusColor = 
                    v.status === "approved" || v.status === "active" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                    v.status === "interviewed" ? "bg-blue-50 text-blue-700 border-blue-200" :
                    v.status === "rejected" ? "bg-rose-50 text-rose-700 border-rose-200" :
                    "bg-amber-50 text-amber-700 border-amber-200";

                  return (
                    <React.Fragment key={v.id}>
                      <tr className="hover:bg-gray-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900">{v.name}</div>
                          {v.occupation && <div className="text-[10px] text-gray-400">{v.occupation} {v.age ? `(${v.age} yrs)` : ""}</div>}
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          <div>{v.email}</div>
                          <div className="text-[10px] text-gray-400 font-mono">{v.phone}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-orange-700">{v.skills || "General Service"}</td>
                        <td className="py-3 px-4 text-gray-500 capitalize">{v.availability || "Flexible"}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusColor}`}>
                            {v.status || "pending"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              type="button"
                              onClick={() => toggleExpand(v.id)}
                              title={isExpanded ? "Collapse Details" : "View Accordion Details"}
                              className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(v)}
                              title="Edit Volunteer Application"
                              className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingVolunteer(v)}
                              title="Delete Volunteer"
                              className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Accordion Row */}
                      {isExpanded && (
                        <tr className="bg-orange-50/40 border-b border-orange-100">
                          <td colSpan={6} className="p-4">
                            <div className="bg-white p-3.5 rounded-xl border border-orange-200/80 shadow-2xs space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2">
                                <span className="font-bold text-gray-900 text-xs flex items-center space-x-1.5">
                                  <HeartHandshake className="w-4 h-4 text-orange-600" />
                                  <span>Volunteer Application Details #{v.id}</span>
                                </span>
                                <span className="text-[10px] text-gray-400">
                                  Submitted on: {formatDate(v.created_at)}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Motivation / Reason to Serve:</span>
                                  <p className="text-gray-700 bg-gray-50 p-2 rounded-lg border border-gray-200/60 leading-relaxed text-[11px]">
                                    "{v.reason || "Wants to dedicate time to the care of elders at Sant Baba Moni Sahib Vriddh Anand Ashram."}"
                                  </p>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Profile & Availability:</span>
                                  <div className="text-gray-700 bg-gray-50 p-2 rounded-lg border border-gray-200/60 space-y-1 text-[11px]">
                                    <div><strong>Occupation:</strong> {v.occupation || "Not stated"}</div>
                                    <div><strong>Age:</strong> {v.age || "Not specified"}</div>
                                    <div><strong>Schedule:</strong> {v.availability || "Flexible"}</div>
                                  </div>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Quick Actions:</span>
                                  <div className="flex flex-col gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEdit(v)}
                                      className="py-1 px-2.5 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold rounded-lg border border-orange-200 text-left flex items-center justify-between transition-colors"
                                    >
                                      <span>Update Status & Notes</span>
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingVolunteer(v)}
                                      className="py-1 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg border border-rose-200 text-left flex items-center justify-between transition-colors"
                                    >
                                      <span>Delete Application</span>
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Volunteer Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <Plus className="w-4 h-4 text-orange-600" />
                <span>Add Volunteer Application</span>
              </h4>
              <button type="button" onClick={() => setIsAddOpen(false)} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdd} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Anand Deshmukh"
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com"
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="10-digit number"
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Occupation</label>
                  <input
                    type="text"
                    value={formData.occupation}
                    onChange={e => setFormData({ ...formData, occupation: e.target.value })}
                    placeholder="e.g. Teacher, Engineer"
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500 bg-white"
                  >
                    <option value="pending">Pending Review</option>
                    <option value="interviewed">Interviewed</option>
                    <option value="approved">Approved</option>
                    <option value="active">Active Volunteer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Skills & Service Areas</label>
                <input
                  type="text"
                  value={formData.skills}
                  onChange={e => setFormData({ ...formData, skills: e.target.value })}
                  placeholder="e.g. Healthcare, Cooking, Music, General Care"
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Motivation / Notes</label>
                <textarea
                  rows={2}
                  value={formData.reason}
                  onChange={e => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Reason for volunteering..."
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  {submitting ? "Adding..." : "Save Volunteer"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Volunteer Modal */}
      {editingVolunteer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <Edit3 className="w-4 h-4 text-blue-600" />
                <span>Edit Volunteer #{editingVolunteer.id}</span>
              </h4>
              <button type="button" onClick={() => setEditingVolunteer(null)} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Application Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500 bg-white font-bold"
                  >
                    <option value="pending">Pending</option>
                    <option value="interviewed">Interviewed</option>
                    <option value="approved">Approved</option>
                    <option value="active">Active</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Availability</label>
                  <input
                    type="text"
                    value={formData.availability}
                    onChange={e => setFormData({ ...formData, availability: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Skills & Services</label>
                <input
                  type="text"
                  value={formData.skills}
                  onChange={e => setFormData({ ...formData, skills: e.target.value })}
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Admin Notes / Remarks</label>
                <textarea
                  rows={2}
                  value={formData.reason}
                  onChange={e => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  {submitting ? "Updating..." : "Update Application"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingVolunteer(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Volunteer Confirmation Modal */}
      {deletingVolunteer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-rose-100 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-2.5 bg-rose-50 rounded-2xl">
                <Trash2 className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-gray-900 text-sm">Delete Volunteer Record?</h4>
            </div>
            <p className="text-xs text-gray-600">
              Are you sure you want to delete the volunteer application for <strong>{deletingVolunteer.name}</strong>? This action cannot be undone.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={submitting}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer text-xs"
              >
                {submitting ? "Deleting..." : "Confirm Delete"}
              </button>
              <button
                type="button"
                onClick={() => setDeletingVolunteer(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl cursor-pointer text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Management: Registrations Tab (Resident Elder Admissions) ───────────────────
function RegistrationsTab({ showToast }) {
  const {
    tableQueryResult: { data: registrations, loading, refetch },
    setFilters,
  } = useTable({
    resource: "registrations",
    fetchFn: registrationsApi.getAll,
    initialPageSize: 10,
  });

  const tableRef = useRef(null);
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingResident, setEditingResident] = useState(null);
  const [deletingResident, setDeletingResident] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    elder_name: "",
    elder_age: "",
    guardian_name: "",
    guardian_phone: "",
    guardian_email: "",
    medical_conditions: "",
    status: "admitted"
  });

  const toggleExpand = (id) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOpenAdd = () => {
    setFormData({
      elder_name: "",
      elder_age: "",
      guardian_name: "",
      guardian_phone: "",
      guardian_email: "",
      medical_conditions: "",
      status: "admitted"
    });
    setIsAddOpen(true);
  };

  const handleOpenEdit = (r) => {
    setEditingResident(r);
    setFormData({
      elder_name: r.elder_name || "",
      elder_age: r.elder_age || "",
      guardian_name: r.guardian_name || "",
      guardian_phone: r.guardian_phone || "",
      guardian_email: r.guardian_email || "",
      medical_conditions: r.medical_conditions || "",
      status: r.status || "admitted"
    });
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!formData.elder_name.trim() || !formData.guardian_name.trim() || !formData.guardian_phone.trim()) {
      showToast?.("Elder name, guardian name, and contact phone are required.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await registrationsApi.create(formData);
      showToast?.(`Resident elder admission for ${formData.elder_name} registered!`, "success");
      setIsAddOpen(false);
      refetch?.();
    } catch (err) {
      showToast?.(err.message || "Failed to register admission", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingResident) return;
    setSubmitting(true);
    try {
      await registrationsApi.update(editingResident.id, formData);
      showToast?.(`Resident admission record for ${formData.elder_name} updated!`, "success");
      setEditingResident(null);
      refetch?.();
    } catch (err) {
      showToast?.(err.message || "Failed to update admission", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingResident) return;
    const rToDelete = deletingResident;
    setDeletingResident(null);
    showToast?.(`Admission record for ${rToDelete.elder_name} deleted.`, "info");
    try {
      await registrationsApi.delete(rToDelete.id);
      refetch?.();
    } catch (err) {
      showToast?.(err.message || "Failed to delete admission record", "error");
      refetch?.();
    }
  };

  if (loading) return <div className="text-center py-12 text-gray-400 text-xs font-medium">Loading admission records...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Resident Elder Admissions</h3>
          <p className="text-xs text-gray-500">Manage admitted seniors, emergency contacts, medical records, and sanctuary files.</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Search elder..."
            onChange={e => setFilters([{ field: "elder_name", value: e.target.value }])}
            className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs outline-none bg-white focus:border-orange-500 w-full sm:w-60 shadow-2xs"
          />
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs cursor-pointer shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Elder Admission</span>
          </button>
        </div>
      </div>

      {/* Top Synchronized Horizontal Slider */}
      <TableScrollSlider targetRef={tableRef} title="Elder Admissions Table Slider" />

      <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-2xs">
        <div ref={tableRef} className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[760px]">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200/80 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-4">Elder Resident</th>
                <th className="py-2.5 px-4">Age</th>
                <th className="py-2.5 px-4">Guardian Contact</th>
                <th className="py-2.5 px-4">Medical Conditions</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {registrations.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-gray-400">No admissions found.</td></tr>
              ) : (
                registrations.map(r => {
                  const isExpanded = expandedIds.has(r.id);
                  const refCode = `SBMS-ADM-${String(r.id).padStart(5, "0")}`;
                  const statusBadge = 
                    r.status === "admitted" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                    r.status === "pending" ? "bg-amber-50 text-amber-700 border-amber-200" :
                    "bg-blue-50 text-blue-700 border-blue-200";

                  return (
                    <React.Fragment key={r.id}>
                      <tr className="hover:bg-gray-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900">{r.elder_name}</div>
                          <span className="font-mono text-[10px] text-orange-700 font-semibold bg-orange-50 px-1.5 py-0.5 rounded border border-orange-100">
                            {refCode}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-600 font-semibold">{r.elder_age ? `${r.elder_age} yrs` : "N/A"}</td>
                        <td className="py-3 px-4 text-gray-600">
                          <div className="font-semibold text-gray-900">{r.guardian_name}</div>
                          <div className="text-[10px] text-gray-400 font-mono">{r.guardian_phone}</div>
                        </td>
                        <td className="py-3 px-4 text-gray-600 max-w-xs truncate">
                          {r.medical_conditions || "None reported"}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusBadge}`}>
                            {r.status || "admitted"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              type="button"
                              onClick={() => toggleExpand(r.id)}
                              title={isExpanded ? "Collapse Details" : "Expand Medical & Care Accordion"}
                              className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(r)}
                              title="Edit Resident Record"
                              className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingResident(r)}
                              title="Delete Admission Record"
                              className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Accordion Row for Resident Details */}
                      {isExpanded && (
                        <tr className="bg-orange-50/40 border-b border-orange-100">
                          <td colSpan={6} className="p-4">
                            <div className="bg-white p-4 rounded-xl border border-orange-200/80 shadow-2xs space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2">
                                <div className="flex items-center space-x-2">
                                  <Stethoscope className="w-4 h-4 text-orange-600" />
                                  <span className="font-bold text-gray-900 text-xs">Healthcare & Emergency Admission File — {r.elder_name}</span>
                                </div>
                                <span className="font-mono text-[10px] text-gray-500">
                                  File Ref: {refCode} • Admitted: {formatDate(r.created_at)}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Medical Conditions & Dietary Needs:</span>
                                  <p className="text-gray-700 bg-gray-50 p-2.5 rounded-lg border border-gray-200/60 leading-relaxed text-[11px]">
                                    {r.medical_conditions || "Standard vegetarian diet, general elder mobility oversight, regular medical checkups required."}
                                  </p>
                                </div>

                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Primary Guardian & Emergency Contacts:</span>
                                  <div className="text-gray-700 bg-gray-50 p-2.5 rounded-lg border border-gray-200/60 space-y-1 text-[11px]">
                                    <div><strong>Guardian Name:</strong> {r.guardian_name}</div>
                                    <div><strong>Direct Helpline:</strong> <a href={`tel:${r.guardian_phone}`} className="text-orange-600 font-bold hover:underline">{r.guardian_phone}</a></div>
                                    <div><strong>Email:</strong> {r.guardian_email || "No email on record"}</div>
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Management Actions:</span>
                                  <div className="flex flex-col gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEdit(r)}
                                      className="py-1.5 px-3 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold rounded-lg border border-orange-200 text-left flex items-center justify-between transition-colors cursor-pointer"
                                    >
                                      <span>Edit Admission Details</span>
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingResident(r)}
                                      className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg border border-rose-200 text-left flex items-center justify-between transition-colors cursor-pointer"
                                    >
                                      <span>Delete Admission File</span>
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Elder Admission Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <Plus className="w-4 h-4 text-orange-600" />
                <span>Register Elder Resident</span>
              </h4>
              <button type="button" onClick={() => setIsAddOpen(false)} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdd} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Elder Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.elder_name}
                    onChange={e => setFormData({ ...formData, elder_name: e.target.value })}
                    placeholder="e.g. Ramrao Deshmukh"
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Age</label>
                  <input
                    type="number"
                    value={formData.elder_age}
                    onChange={e => setFormData({ ...formData, elder_age: e.target.value })}
                    placeholder="e.g. 74"
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.guardian_name}
                    onChange={e => setFormData({ ...formData, guardian_name: e.target.value })}
                    placeholder="Contact person"
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Guardian Phone *</label>
                  <input
                    type="tel"
                    required
                    value={formData.guardian_phone}
                    onChange={e => setFormData({ ...formData, guardian_phone: e.target.value })}
                    placeholder="Emergency Phone"
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Guardian Email</label>
                  <input
                    type="email"
                    value={formData.guardian_email}
                    onChange={e => setFormData({ ...formData, guardian_email: e.target.value })}
                    placeholder="email@example.com"
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Admission Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500 bg-white"
                  >
                    <option value="admitted">Admitted Resident</option>
                    <option value="pending">Under Review</option>
                    <option value="discharged">Discharged</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Medical Conditions, Diet & Care Notes</label>
                <textarea
                  rows={2.5}
                  value={formData.medical_conditions}
                  onChange={e => setFormData({ ...formData, medical_conditions: e.target.value })}
                  placeholder="[Mobility: Walking stick] [Diet: Diabetic vegetarian] [Notes: Regular BP monitoring]"
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  {submitting ? "Registering..." : "Save Resident Admission"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Elder Admission Modal */}
      {editingResident && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <Edit3 className="w-4 h-4 text-blue-600" />
                <span>Edit Admission — {editingResident.elder_name}</span>
              </h4>
              <button type="button" onClick={() => setEditingResident(null)} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Elder Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.elder_name}
                    onChange={e => setFormData({ ...formData, elder_name: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Age</label>
                  <input
                    type="number"
                    value={formData.elder_age}
                    onChange={e => setFormData({ ...formData, elder_age: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Guardian Name</label>
                  <input
                    type="text"
                    required
                    value={formData.guardian_name}
                    onChange={e => setFormData({ ...formData, guardian_name: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Guardian Phone</label>
                  <input
                    type="tel"
                    required
                    value={formData.guardian_phone}
                    onChange={e => setFormData({ ...formData, guardian_phone: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Guardian Email</label>
                  <input
                    type="email"
                    value={formData.guardian_email}
                    onChange={e => setFormData({ ...formData, guardian_email: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500 bg-white font-bold"
                  >
                    <option value="admitted">Admitted</option>
                    <option value="pending">Under Review</option>
                    <option value="discharged">Discharged</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Medical Conditions & Care Notes</label>
                <textarea
                  rows={2.5}
                  value={formData.medical_conditions}
                  onChange={e => setFormData({ ...formData, medical_conditions: e.target.value })}
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  {submitting ? "Saving..." : "Update Admission Record"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingResident(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Elder Admission Confirmation Modal */}
      {deletingResident && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-rose-100 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-2.5 bg-rose-50 rounded-2xl">
                <Trash2 className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-gray-900 text-sm">Delete Admission File?</h4>
            </div>
            <p className="text-xs text-gray-600">
              Are you sure you want to delete the admission file for <strong>{deletingResident.elder_name}</strong>? This action cannot be undone.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={submitting}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer text-xs"
              >
                {submitting ? "Deleting..." : "Confirm Delete"}
              </button>
              <button
                type="button"
                onClick={() => setDeletingResident(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl cursor-pointer text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Content: Contact Messages Tab ──────────────────────────────────────────────
function ContactMessagesTab({ showToast }) {
  const [data, setData] = useState([]);
  const [replyingMessage, setReplyingMessage] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replySubject, setReplySubject] = useState('');
  const [isSending, setIsSending] = useState(false);

  const fetchMessages = () => {
    contactApi.getAll().then(res => setData(res.messages || [])).catch(err => { console.error('ContactMessages fetch failed:', err); });
  };

  useEffect(() => { fetchMessages(); }, []);

  const handleOpenReply = (m) => {
    setReplyingMessage(m);
    setReplySubject('Re: ' + (m.subject || 'Inquiry to Sant Baba Moni Sahib Vriddh Anand Ashram'));
    setReplyText(`Dear ${m.name},

Thank you for reaching out to Sant Baba Moni Sahib Vriddh Anand Ashram.

`);
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyingMessage || !replyText.trim()) return;
    setIsSending(true);
    try {
      await contactApi.reply(replyingMessage.id, {
        replyText: replyText.trim(),
        subject: replySubject.trim()
      });
      showToast?.('Reply sent successfully via email!', 'success');
      setReplyingMessage(null);
      setReplyText('');
      fetchMessages();
    } catch (err) {
      showToast?.(err.message || 'Failed to send reply email', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-gray-100">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Public Contact Inquiries & Replies</h3>
          <p className="text-xs text-gray-500 mt-0.5">Manage messages submitted via website and dispatch official email replies.</p>
        </div>
      </div>

      {/* Reply Modal */}
      {replyingMessage && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <Mail className="w-4 h-4 text-orange-600" />
                <span>Reply by Email to {replyingMessage.name}</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setReplyingMessage(null)} 
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl text-xs space-y-1 text-gray-600">
              <p><strong>To:</strong> {replyingMessage.email}</p>
              <p><strong>Original Message:</strong> "{replyingMessage.message}"</p>
            </div>

            <form onSubmit={handleSendReply} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Email Subject</label>
                <input
                  type="text"
                  required
                  value={replySubject}
                  onChange={e => setReplySubject(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Reply Message Body *</label>
                <textarea
                  rows={5}
                  required
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReplyingMessage(null)}
                  className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="px-5 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold hover:bg-orange-700 disabled:opacity-50 flex items-center space-x-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isSending ? 'Sending Email...' : 'Send Official Email'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {data.map(m => (
          <div key={m.id} className="p-4 bg-gray-50/60 rounded-2xl border border-gray-200/80 space-y-2">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1">
              <div className="font-bold text-xs text-gray-900">
                {m.name} <span className="text-gray-500 font-normal">({m.email})</span> {m.phone && <span className="font-mono text-gray-600 font-normal">• {m.phone}</span>}
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] text-gray-400 font-mono">{formatDate(m.created_at)}</span>
                {m.replied_at ? (
                  <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-800 text-[10px] font-bold">
                    Replied
                  </span>
                ) : (
                  <button
                    onClick={() => handleOpenReply(m)}
                    className="px-2.5 py-1 bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold rounded-lg transition-all flex items-center space-x-1 cursor-pointer"
                  >
                    <Mail className="w-3 h-3" />
                    <span>Reply</span>
                  </button>
                )}
              </div>
            </div>
            {m.subject && <div className="text-xs font-semibold text-orange-950">Subject: {m.subject}</div>}
            <div className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">{m.message}</div>
            {m.reply_text && (
              <div className="mt-2 p-3 bg-white rounded-xl border border-orange-100 text-xs text-gray-600 space-y-1">
                <div className="text-[10px] font-bold text-orange-600 uppercase tracking-wider">Ashram Reply Sent:</div>
                <div className="whitespace-pre-wrap">{m.reply_text}</div>
              </div>
            )}
          </div>
        ))}
        {data.length === 0 && <div className="text-center py-10 text-gray-400 text-xs">No contact inquiries received.</div>}
      </div>
    </div>
  );
}

// ── Content: Visitor Reflections & Reviews Tab ───────────────────────────
function ReviewsTab({ showToast, onUpdate }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState(null);

  const fetchReviews = useCallback(() => {
    setLoading(true);
    reviewsApi.getAll()
      .then((res) => {
        setReviews(res.reviews || []);
      })
      .catch((err) => {
        showToast?.("Failed to load visitor reflections: " + err.message, "error");
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleApprove = async (id) => {
    // 0ms instant optimistic update
    setReviews(prev => prev.map(r => r.id === id ? { ...r, status: "approved" } : r));
    showToast?.("Visitor reflection approved and published live!", "success");
    try {
      await reviewsApi.approve(id);
      onUpdate?.();
    } catch (err) {
      fetchReviews();
      showToast?.("Approval failed: " + err.message, "error");
    }
  };

  const handleReject = async (id) => {
    // 0ms instant optimistic update
    setReviews(prev => prev.map(r => r.id === id ? { ...r, status: "rejected" } : r));
    showToast?.("Reflection marked as rejected.", "info");
    try {
      await reviewsApi.reject(id);
      onUpdate?.();
    } catch (err) {
      fetchReviews();
      showToast?.("Rejection failed: " + err.message, "error");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this reflection?")) return;
    // 0ms instant optimistic update
    setReviews(prev => prev.filter(r => r.id !== id));
    showToast?.("Reflection deleted permanently.", "info");
    try {
      await reviewsApi.delete(id);
      onUpdate?.();
    } catch (err) {
      fetchReviews();
      showToast?.("Delete failed: " + err.message, "error");
    }
  };

  const filteredReviews = reviews.filter(r => {
    if (filter !== "all" && r.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = (r.name || "").toLowerCase().includes(q);
      const matchRel = (r.relationship || "").toLowerCase().includes(q);
      const matchComment = (r.comment || "").toLowerCase().includes(q);
      return matchName || matchRel || matchComment;
    }
    return true;
  });

  const pendingCount = reviews.filter(r => r.status === "pending").length;
  const approvedCount = reviews.filter(r => r.status === "approved").length;
  const rejectedCount = reviews.filter(r => r.status === "rejected").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div>
          <h2 className="text-xl font-black text-gray-900 font-serif flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-orange-600" />
            <span>Visitor Reflections & Experiences</span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Review, approve, and moderate testimonials submitted by ashram visitors, donors, and resident families.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchReviews}
          disabled={loading}
          className="self-start sm:self-auto px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold rounded-xl border border-orange-200 transition-colors flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-3.5 space-y-1">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Submissions</div>
          <div className="text-2xl font-black text-gray-900">{reviews.length}</div>
        </div>
        <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 space-y-1">
          <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider flex items-center space-x-1">
            <span>Pending Moderation</span>
          </div>
          <div className="text-2xl font-black text-amber-900">{pendingCount}</div>
        </div>
        <div className="bg-green-50 border border-green-200/80 rounded-2xl p-3.5 space-y-1">
          <div className="text-[11px] font-bold text-green-700 uppercase tracking-wider">Approved & Live</div>
          <div className="text-2xl font-black text-green-900">{approvedCount}</div>
        </div>
        <div className="bg-red-50 border border-red-200/80 rounded-2xl p-3.5 space-y-1">
          <div className="text-[11px] font-bold text-red-700 uppercase tracking-wider">Rejected</div>
          <div className="text-2xl font-black text-red-900">{rejectedCount}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50 p-2.5 rounded-2xl border border-gray-200">
        <div className="flex items-center space-x-1 w-full sm:w-auto overflow-x-auto">
          {[
            { id: "all", label: "All Reflections", count: reviews.length },
            { id: "pending", label: "Pending", count: pendingCount, highlight: pendingCount > 0 },
            { id: "approved", label: "Approved", count: approvedCount },
            { id: "rejected", label: "Rejected", count: rejectedCount }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center space-x-1.5 ${
                filter === tab.id
                  ? "bg-white text-orange-600 shadow-2xs border border-orange-200"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                tab.highlight ? "bg-amber-500 text-white font-bold" : "bg-gray-200 text-gray-700"
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search author, role or text..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* Reflections List */}
      {loading ? (
        <div className="text-center py-16 space-y-3">
          <div className="w-8 h-8 border-3 border-orange-200 border-t-orange-600 rounded-full animate-spin mx-auto" />
          <p className="text-xs text-gray-500 font-semibold">Loading reflections...</p>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="text-center py-16 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 space-y-2">
          <MessageSquare className="w-8 h-8 text-gray-300 mx-auto" />
          <div className="text-xs font-bold text-gray-600">No reflections found</div>
          <p className="text-[11px] text-gray-400 max-w-sm mx-auto">
            {filter !== "all" 
              ? `There are no ${filter} reflections at this time.`
              : "No visitor reflections have been submitted yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredReviews.map((r) => {
            const isPending = r.status === "pending";
            const isApproved = r.status === "approved";
            const isRejected = r.status === "rejected";
            const isProcessing = actionId === r.id;

            return (
              <div
                key={r.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-3 ${
                  isPending 
                    ? "bg-amber-50/30 border-amber-200/90 shadow-2xs"
                    : isApproved
                    ? "bg-white border-gray-200/90 hover:border-orange-200"
                    : "bg-red-50/20 border-red-200/70"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-full bg-orange-100 border border-orange-200 flex items-center justify-center font-bold text-orange-800 text-xs shrink-0">
                      {(r.name || "A")[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-gray-900 flex items-center space-x-2">
                        <span>{r.name}</span>
                        {r.relationship && (
                          <span className="text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full font-normal">
                            {r.relationship}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-gray-400 font-mono">
                        {formatDate(r.created_at)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 self-start sm:self-auto">
                    {/* Stars */}
                    <div className="flex items-center space-x-0.5 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200/60">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= (r.rating || 5)
                              ? "text-amber-400 fill-amber-400"
                              : "text-gray-200"
                          }`}
                        />
                      ))}
                    </div>

                    {/* Status Pill */}
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center space-x-1 ${
                      isPending
                        ? "bg-amber-100 text-amber-800 border border-amber-200"
                        : isApproved
                        ? "bg-green-100 text-green-800 border border-green-200"
                        : "bg-red-100 text-red-800 border border-red-200"
                    }`}>
                      <span>{isPending ? "● Pending" : isApproved ? "✓ Approved" : "✕ Rejected"}</span>
                    </span>
                  </div>
                </div>

                {/* Comment quote box */}
                <div className="p-3 bg-white/80 rounded-xl border border-gray-100 text-xs text-gray-700 leading-relaxed italic whitespace-pre-wrap">
                  "{r.comment}"
                </div>

                {/* Moderation Actions */}
                <div className="flex items-center justify-end space-x-2 pt-1 border-t border-gray-100/80">
                  {!isApproved && (
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleApprove(r.id)}
                      className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve & Publish</span>
                    </button>
                  )}

                  {!isRejected && (
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleReject(r.id)}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs rounded-xl transition-all flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Reject</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleDelete(r.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    title="Delete permanently"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Content: Users Management Tab ─────────────────────────────────────────────
function UsersTab({ showToast }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authApi.getUsers()
      .then(d => { setUsers(d.users || []); setLoading(false); })
      .catch(err => { console.error('Users fetch failed:', err); setLoading(false); });
  }, []);

  if (loading) return <div className="text-center py-12 text-gray-400 text-xs font-medium">Loading registered users...</div>;

  const filtered = users.filter(u => 
    u.name?.toLowerCase().includes(search.toLowerCase()) || 
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.phone?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-100">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Registered Users & Donors</h3>
          <p className="text-xs text-gray-500">View and manage registered accounts, member emails, and activity.</p>
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search users..."
            className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
          />
          <span className="px-2.5 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-bold shrink-0">
            {filtered.length} Users
          </span>
        </div>
      </div>

      <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-200/80 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
              <th className="py-2.5 px-4">User</th>
              <th className="py-2.5 px-4">Role</th>
              <th className="py-2.5 px-4">Phone</th>
              <th className="py-2.5 px-4">Donations</th>
              <th className="py-2.5 px-4">Joined Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map(u => (
              <tr key={u.id} className="hover:bg-gray-50/60">
                <td className="py-3 px-4">
                  <div className="font-semibold text-gray-900">{u.name}</div>
                  <div className="text-[11px] text-gray-500">{u.email}</div>
                </td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {u.role || 'donor'}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono text-gray-600">{u.phone || '—'}</td>
                <td className="py-3 px-4">
                  <span className="font-bold text-gray-900">₹{formatINR(u.total_donated || 0)}</span>
                  <span className="text-[10px] text-gray-400 block">{u.donation_count || 0} contribution(s)</span>
                </td>
                <td className="py-3 px-4 text-gray-500">{formatDate(u.created_at)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="py-8 text-center text-gray-400">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Overview KPI Bar & High-Density Charts ────────────────────────────────────
function OverviewTab({ setActiveTab, showToast }) {
  const [stats, setStats] = useState({
    donations: [],
    causeAllocation: [],
    volunteerSkills: [],
    volunteers: 0,
    registrations: 0,
    users: 0,
    pendingApprovals: 0,
    totalAmount: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      donationsApi.getAllDonations().catch(() => ({ donations: [] })),
      volunteerApi.getAll().catch(() => ({ volunteers: [] })),
      registrationsApi.getAll().catch(() => ({ registrations: [] })),
      authApi.getUsers().catch(() => ({ users: [] })),
      galleryApi.getRequests().catch(() => ({ requests: [] }))
    ]).then(([donResponse, volResponse, regResponse, subResponse, reqResponse]) => {
      const dons = donResponse.donations || [];
      const vols = volResponse.volunteers || [];
      const regs = regResponse.registrations || [];
      const usersList = subResponse.users || [];
      const reqs = reqResponse.requests || [];

      const verified = dons.filter(d => d.status === 'verified');
      const pendingDons = dons.filter(d => d.status === 'pending' || d.status === 'pending').length;
      const pendingPhotos = reqs.filter(r => r.status === 'pending').length;
      const totalAmt = verified.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

      // Line Chart Data
      const monthlyData = {};
      verified.forEach(d => {
        if (!d.created_at) return;
        const date = new Date(d.created_at);
        if (isNaN(date.getTime())) return;
        const label = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        monthlyData[label] = (monthlyData[label] || 0) + (Number(d.amount) || 0);
      });

      // Always show the last 6 calendar months (zero-filled) so axes/line render
      // even with sparse data; donors see an honest flat line, not a broken shell.
      const monthLabels = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        monthLabels.push(d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }));
      }
      const hasAnyDonation = Object.keys(monthlyData).length > 0;
      const lineChartData = monthLabels.map(month => ({
        month,
        amount: monthlyData[month] || 0,
        target: Math.round((monthlyData[month] || 0) * 1.35 + 500)
      }));

      // Donut Chart Data
      // Estimated allocation of verified totals (ashram's published split) — no fake fallback when empty
      const causeData = totalAmt > 0 ? [
        { name: 'General Welfare', value: Math.round(totalAmt * 0.5) },
        { name: 'Medical Care', value: Math.round(totalAmt * 0.3) },
        { name: 'Daily Meals', value: Math.round(totalAmt * 0.2) }
      ] : [];

      // Bar Chart Data
      let medicalCount = 0;
      let teachingCount = 0;
      let eventCount = 0;
      vols.forEach(v => {
        const s = (v.skills || '').toLowerCase();
        if (s.includes('med') || s.includes('health') || s.includes('doctor') || s.includes('nurse')) medicalCount++;
        else if (s.includes('teach') || s.includes('edu') || s.includes('train')) teachingCount++;
        else eventCount++;
      });
      if (vols.length === 0) { medicalCount = 0; teachingCount = 0; eventCount = 0; }

      const skillsData = [
        { category: 'Medical Support', count: medicalCount },
        { category: 'Teaching & Edu', count: teachingCount },
        { category: 'Event Support', count: eventCount }
      ];

      setStats({
        donations: lineChartData,
        causeAllocation: causeData,
        volunteerSkills: skillsData,
        volunteers: vols.length,
        registrations: regs.length,
        users: usersList.length,
        pendingApprovals: pendingDons + pendingPhotos,
        totalAmount: totalAmt
      });
      setLoading(false);
    }).catch(err => { console.error('Overview stats fetch failed:', err); setLoading(false); });
  }, []);

  const COLORS = ['#ea580c', '#3b82f6', '#10b981', '#f59e0b'];

  const handleDownloadBackup = async () => {
    try {
      showToast?.('Exporting database backup...', 'info');
      const blob = await authApi.downloadDbBackup();
      saveAs(blob, 'vriddhanand_db_backup.sqlite');
      showToast?.('Database backup exported!', 'success');
    } catch (err) {
      showToast?.(err.message || 'Backup failed', 'error');
    }
  };

  if (loading) return <div className="text-center py-12 text-xs font-semibold text-gray-400">Loading metrics...</div>;

  return (
    <div className="space-y-6">
      
      {/* 3. Compact 4-Column KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-lift p-4 bg-orange-50/50 border border-orange-200/60 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-orange-700 uppercase tracking-wider">Total Donations</span>
          <div className="mt-2">
            <span className="text-xl font-extrabold text-gray-900">₹{formatINR(stats.totalAmount)}</span>
            <p className="text-[10px] text-gray-500 font-medium mt-0.5">80G Tax Exempted</p>
          </div>
        </div>

        <div className="card-lift p-4 bg-blue-50/50 border border-blue-200/60 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">Active Volunteers</span>
          <div className="mt-2">
            <span className="text-xl font-extrabold text-gray-900">{stats.volunteers}</span>
            <p className="text-[10px] text-gray-500 font-medium mt-0.5">Registered Helpers</p>
          </div>
        </div>

        <div className="card-lift p-4 bg-emerald-50/50 border border-emerald-200/60 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Resident Elders</span>
          <div className="mt-2">
            <span className="text-xl font-extrabold text-gray-900">{stats.registrations}</span>
            <p className="text-[10px] text-gray-500 font-medium mt-0.5">150 Beds Capacity</p>
          </div>
        </div>

        <div className="card-lift p-4 bg-purple-50/50 border border-purple-200/60 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider">Pending Approvals</span>
          <div className="mt-2">
            <span className="text-xl font-extrabold text-gray-900">{stats.pendingApprovals}</span>
            <p className="text-[10px] text-gray-500 font-medium mt-0.5">Action Required</p>
          </div>
        </div>
      </div>

      {/* 4. Quick Action Row */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider shrink-0 pr-2">Quick Actions:</span>
        <button
          onClick={() => setActiveTab('gallery')}
          className="px-3 py-1.5 bg-white border border-gray-200 hover:border-orange-500 rounded-xl text-xs font-semibold text-gray-700 hover:text-orange-600 transition-all cursor-pointer shrink-0 flex items-center space-x-1.5"
        >
          <Camera className="w-3.5 h-3.5 text-orange-500" />
          <span>Approve Pending Media</span>
        </button>
        <button
          onClick={() => setActiveTab('donations')}
          className="px-3 py-1.5 bg-white border border-gray-200 hover:border-orange-500 rounded-xl text-xs font-semibold text-gray-700 hover:text-orange-600 transition-all cursor-pointer shrink-0 flex items-center space-x-1.5"
        >
          <Wallet className="w-3.5 h-3.5 text-emerald-500" />
          <span>Verify Donations</span>
        </button>
        <button
          onClick={() => setActiveTab('registrations')}
          className="px-3 py-1.5 bg-white border border-gray-200 hover:border-orange-500 rounded-xl text-xs font-semibold text-gray-700 hover:text-orange-600 transition-all cursor-pointer shrink-0 flex items-center space-x-1.5"
        >
          <FileSignature className="w-3.5 h-3.5 text-blue-500" />
          <span>View Elder Admissions</span>
        </button>
        <button
          onClick={handleDownloadBackup}
          className="px-3 py-1.5 bg-white border border-gray-200 hover:border-orange-500 rounded-xl text-xs font-semibold text-gray-700 hover:text-orange-600 transition-all cursor-pointer shrink-0 flex items-center space-x-1.5"
        >
          <Download className="w-3.5 h-3.5 text-purple-500" />
          <span>Export Security Backup</span>
        </button>
      </div>

      {/* 4. High-Density Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Line Chart: Funds vs Goal Target */}
        <div className="lg:col-span-2 p-4 rounded-2xl border border-gray-200/80 bg-white space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-xs text-gray-800 uppercase tracking-wider">Donation Revenue vs Goal Target</h4>
            <span className="text-[10px] text-gray-400 font-semibold">Monthly Breakdown</span>
          </div>
          <div className="h-56 w-full">
            {stats.donations.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6">
                <TrendingUp className="w-8 h-8 text-gray-300 mb-2" />
                <p className="text-sm font-bold text-gray-500">No donations yet</p>
                <p className="text-xs text-gray-400 mt-0.5">The revenue chart will appear here as verified donations come in.</p>
              </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.donations} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={10} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} />
                <ChartTooltip formatter={(value) => `₹${formatINR(value)}`} />
                <Line type="monotone" dataKey="amount" name="Funds Raised" stroke="#ea580c" strokeWidth={2.5} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="target" name="Goal Target" stroke="#9ca3af" strokeWidth={1.5} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Donut Chart: Cause Allocation */}
        <div className="p-4 rounded-2xl border border-gray-200/80 bg-white space-y-3 flex flex-col justify-between">
          <h4 className="font-bold text-xs text-gray-800 uppercase tracking-wider">Fund Allocation</h4>
          <div className="h-40 w-full relative flex items-center justify-center">
            {(stats.causeAllocation || []).length === 0 ? (
              <div className="text-center px-4">
                <PieIcon className="w-7 h-7 text-gray-300 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-gray-500">No verified donations yet</p>
              </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.causeAllocation || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={60}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {(stats.causeAllocation || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <ChartTooltip formatter={(value) => `₹${formatINR(value)}`} />
              </PieChart>
            </ResponsiveContainer>
            )}
            <div className="absolute text-center">
              <span className="text-[9px] text-gray-400 font-bold uppercase">Total</span>
              <p className="text-xs font-bold text-gray-900">₹{formatINR(stats.totalAmount)}</p>
            </div>
          </div>
          <div className="space-y-1 text-[11px] font-medium text-gray-600">
            {(stats.causeAllocation || []).map((entry, index) => (
              <div key={entry.name} className="flex justify-between items-center">
                <span className="flex items-center">
                  <span className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  {entry.name}
                </span>
                <span className="font-bold text-gray-800">₹{formatINR(entry.value)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bar Chart: Volunteer Applications */}
        <div className="lg:col-span-3 p-4 rounded-2xl border border-gray-200/80 bg-white space-y-3">
          <h4 className="font-bold text-xs text-gray-800 uppercase tracking-wider">Volunteer Skills Distribution</h4>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.volunteerSkills} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="category" stroke="#9ca3af" fontSize={10} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} />
                <ChartTooltip />
                <Bar dataKey="count" name="Applicants" fill="#ea580c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
}


// ── Submitted Media Approval Tab (Community Submissions) ──────────────────────
function MediaApprovalsTab({ showToast, onUpdate }) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('PENDING'); // PENDING | APPROVED | REJECTED | ALL
  const [previewMedia, setPreviewMedia] = useState(null);
  
  // Action Modals
  const [approvingSub, setApprovingSub] = useState(null);
  const [targetAlbum, setTargetAlbum] = useState('Daily Life');
  const [selectedAlbumId, setSelectedAlbumId] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [targetPosition, setTargetPosition] = useState('');
  const CORE_APPROVAL_ALBUMS = [
    { id: "core-1", title: "Ashram Sanctuaries & Hill View Grounds", category: "campuses" },
    { id: "core-2", title: "Elder Care & Daily Living", category: "daily" },
    { id: "core-3", title: "Spiritual Serenity & Meditation", category: "spiritual" },
    { id: "core-4", title: "Recreation & Community Bonding", category: "daily" },
    { id: "core-5", title: "Historic Milestone: Ghazal Bahaar", category: "celebrations" }
  ];

  const [existingAlbums, setExistingAlbums] = useState(CORE_APPROVAL_ALBUMS);
  const [isCustomAlbum, setIsCustomAlbum] = useState(false);
  const [customAlbumTitle, setCustomAlbumTitle] = useState('');

  // Fetch live existing albums from gallery with real-time sync & tombstone filter
  const reloadApprovalAlbums = useCallback(() => {
    galleryApi.getAll(true)
      .then(d => {
        const serverDeleted = (d.deleted_albums || []).map(x => String(x.title || x.raw_id || "").toLowerCase());
        const localDeleted = (() => {
          try { return JSON.parse(localStorage.getItem("va_deleted_album_ids") || "[]"); } catch { return []; }
        })();
        const allDeleted = Array.from(new Set([...serverDeleted, ...localDeleted.map(s => String(s).toLowerCase())]));

        const fetched = (d?.albums || []).filter(a => 
          !allDeleted.includes(String(a.id).toLowerCase()) && 
          !allDeleted.includes(String(a.title || "").toLowerCase())
        );
        const combined = [...fetched];
        CORE_APPROVAL_ALBUMS.forEach(core => {
          const isDeleted = allDeleted.includes(String(core.id).toLowerCase()) || allDeleted.includes(String(core.title || "").toLowerCase());
          if (!isDeleted && !combined.some(c => (c.title || "").toLowerCase() === core.title.toLowerCase())) {
            combined.push(core);
          }
        });
        setExistingAlbums(combined);
        if (combined.length > 0 && !selectedAlbumId) {
          const match = combined.find(a => (a.title || "").toLowerCase().includes("elder care")) || combined[0];
          setSelectedAlbumId(String(match.id));
          setTargetAlbum(match.title);
        }
      })
      .catch(() => {
        setExistingAlbums(CORE_APPROVAL_ALBUMS);
      });
  }, [selectedAlbumId]);

  useEffect(() => {
    reloadApprovalAlbums();
    window.addEventListener("gallery_updated", reloadApprovalAlbums);
    const handleStorage = (e) => {
      if (e.key === "va_gallery_sync_ts") reloadApprovalAlbums();
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("gallery_updated", reloadApprovalAlbums);
      window.removeEventListener("storage", handleStorage);
    };
  }, [reloadApprovalAlbums]);
  
  const [rejectingSub, setRejectingSub] = useState(null);
  const [rejectNote, setRejectNote] = useState('Does not meet publication guidelines.');
  
  const [deletingSubId, setDeletingSubId] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchSubmissions = useCallback(() => {
    setLoading(true);
    mediaSubmissionsApi.getAdminSubmissions(filter)
      .then(res => {
        setSubmissions(res.submissions || []);
      })
      .catch(err => {
        console.error('Failed to load media submissions:', err);
        showToast?.('Error loading media submissions: ' + err.message, 'error');
      })
      .finally(() => setLoading(false));
  }, [filter, showToast]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  useEffect(() => {
    const handleSync = () => fetchSubmissions();
    window.addEventListener('gallery_updated', handleSync);
    const handleStorage = (e) => {
      if (e.key === 'va_gallery_sync_ts') fetchSubmissions();
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('gallery_updated', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [fetchSubmissions]);

  const handleApprove = async () => {
    if (!approvingSub) return;
    const subToApprove = approvingSub;
    const chosenAlbum = existingAlbums.find(a => String(a.id) === String(selectedAlbumId)) || existingAlbums.find(a => a.title === targetAlbum);
    const rawTitle = isCustomAlbum
      ? (customAlbumTitle.trim() || 'Community Shared')
      : (chosenAlbum?.title || (typeof targetAlbum === 'object' ? targetAlbum?.title : targetAlbum) || 'Elder Care & Daily Living');
    const albumToUse = typeof rawTitle === 'string' ? rawTitle.trim() : 'Elder Care & Daily Living';
    const albumIdToUse = isCustomAlbum ? null : (chosenAlbum?.id && !String(chosenAlbum.id).startsWith("core-") && !isNaN(parseInt(chosenAlbum.id, 10)) ? parseInt(chosenAlbum.id, 10) : null);

    if (!albumToUse) {
      showToast?.('Please select or specify a target album.', 'error');
      return;
    }

    const subIdentifier = subToApprove.id || subToApprove.tracking_number;
    const noteToSend = adminNote;
    const posToSend = targetPosition ? parseInt(targetPosition, 10) : undefined;

    // ── 0ms INSTANT OPTIMISTIC UI UPDATE ──
    setApprovingSub(null);
    setAdminNote('');
    setTargetPosition('');
    setIsCustomAlbum(false);
    setCustomAlbumTitle('');

    setSubmissions(prev => prev.map(s => {
      if (String(s.id) === String(subToApprove.id) || String(s.tracking_number) === String(subIdentifier)) {
        return { ...s, status: 'APPROVED' };
      }
      return s;
    }));

    showToast?.(`✓ Media approved and published to "${albumToUse}"!`, 'success');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gallery_updated'));
    }
    onUpdate?.();

    try {
      const res = await mediaSubmissionsApi.approve(subIdentifier, {
        target_album_id: albumIdToUse,
        target_album_title: albumToUse,
        admin_note: noteToSend,
        display_order: posToSend
      });
      if (res && res.success === false) {
        showToast?.(res.error || "Could not approve submission", "error");
        fetchSubmissions();
        return;
      }
      fetchSubmissions();
    } catch (err) {
      fetchSubmissions();
      showToast?.(err.details?.error || err.details?.message || err.message || 'Error approving media', 'error');
    }
  };

  const handleReject = async () => {
    if (!rejectingSub) return;
    const subToReject = rejectingSub;
    const noteToSend = rejectNote;

    // ── 0ms INSTANT OPTIMISTIC UI UPDATE ──
    setRejectingSub(null);
    setRejectNote('Does not meet publication guidelines.');

    setSubmissions(prev => prev.map(s => {
      if (String(s.id) === String(subToReject.id)) {
        return { ...s, status: 'REJECTED' };
      }
      return s;
    }));

    showToast?.(`Media #${subToReject.id} marked as REJECTED.`, 'info');
    onUpdate?.();

    try {
      await mediaSubmissionsApi.reject(subToReject.id, {
        admin_note: noteToSend
      });
      fetchSubmissions();
    } catch (err) {
      fetchSubmissions();
      showToast?.(err.message || 'Error rejecting media', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deletingSubId) return;
    const idToDelete = deletingSubId;

    // ── 0ms INSTANT OPTIMISTIC UI UPDATE ──
    setDeletingSubId(null);
    setSubmissions(prev => prev.filter(s => String(s.id) !== String(idToDelete)));
    showToast?.(`Media #${idToDelete} permanently deleted.`, 'info');
    onUpdate?.();

    try {
      await mediaSubmissionsApi.delete(idToDelete);
      fetchSubmissions();
    } catch (err) {
      fetchSubmissions();
      showToast?.(err.message || 'Error deleting media', 'error');
    }
  };

  const getPreviewFileUrl = (sub) => {
    const token = localStorage.getItem('token') || localStorage.getItem('va_token') || '';
    return `${BASE}/admin/media-submissions/${sub.id}/file?token=${encodeURIComponent(token)}`;
  };

  const pendingCount = submissions.filter(s => s.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="text-lg font-bold text-gray-900">User-Submitted Media Approval</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold font-mono">
              {pendingCount} Awaiting Review
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Review community photos and videos submitted by visitors before publishing them to the public gallery.
          </p>
        </div>

        {/* Status Filter Chips */}
        <div className="flex items-center space-x-1.5 bg-gray-100 p-1 rounded-xl text-xs font-semibold self-stretch sm:self-auto">
          {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map(st => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                filter === st
                  ? 'bg-white text-orange-600 font-bold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {st === 'PENDING' ? '⏳ Pending' : st === 'APPROVED' ? '✓ Approved' : st === 'REJECTED' ? '✕ Rejected' : 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Submissions Grid */}
      {loading ? (
        <div className="text-center py-16 text-gray-400 text-xs font-medium animate-pulse">
          Loading media submissions queue...
        </div>
      ) : submissions.length === 0 ? (
        <div className="text-center py-16 text-gray-400 border-2 border-dashed border-gray-200 rounded-3xl space-y-2">
          <Camera className="w-12 h-12 mx-auto text-gray-300" />
          <h4 className="font-bold text-gray-700 text-sm">No submissions in this queue</h4>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {filter === 'PENDING'
              ? 'All user-submitted photos and videos have been processed.'
              : 'No media records match the selected filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {submissions.map(sub => {
            const isVid = sub.media_type === 'video';
            const fileUrl = getPreviewFileUrl(sub);

            return (
              <div
                key={sub.id}
                className="bg-white rounded-2xl border border-gray-200/90 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                {/* Media Preview Container */}
                <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden group">
                  {isVid ? (
                    <video
                      src={fileUrl}
                      controls
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img loading="lazy" decoding="async"
                      src={fileUrl}
                      alt={sub.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}

                  {/* Status Overlay Badge & Reference Number */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 pointer-events-none">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm ${
                      sub.status === 'APPROVED'
                        ? 'bg-emerald-500 text-white'
                        : sub.status === 'REJECTED'
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-400 text-amber-950'
                    }`}>
                      {sub.status}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-mono font-bold backdrop-blur-xs">
                      Ref #{sub.tracking_number || sub.id}
                    </span>
                  </div>

                  {/* Expand Preview Button */}
                  <button
                    type="button"
                    onClick={() => setPreviewMedia(sub)}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/60 hover:bg-black text-white transition-all cursor-pointer"
                    title="Fullscreen Preview"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>

                  <div className="absolute bottom-2 left-2 right-2 text-white/90 text-[10px] bg-black/50 backdrop-blur-sm px-2 py-0.5 rounded flex items-center justify-between pointer-events-none">
                    <span>{sub.media_type.toUpperCase()}</span>
                    <span>{(sub.file_size / (1024 * 1024)).toFixed(2)} MB</span>
                  </div>
                </div>

                {/* Information Body */}
                <div className="p-4 space-y-2.5 flex-1">
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm line-clamp-1">{sub.caption}</h4>
                    {sub.description && (
                      <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{sub.description}</p>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-gray-50 text-[11px] text-gray-600 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Tracking Ref:</span>
                      <strong className="font-mono text-orange-600 font-bold">#{sub.tracking_number || sub.id}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Submitter:</span>
                      <strong className="text-gray-900 truncate max-w-[150px]">{sub.submitter_name}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Email:</span>
                      <span className="truncate max-w-[150px] font-mono">{sub.submitter_email}</span>
                    </div>
                    {sub.submitter_phone && (
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Phone:</span>
                        <span className="font-mono">{sub.submitter_phone}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Category:</span>
                      <span className="text-orange-700 font-semibold">{sub.category || 'Ashram Life'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Submitted:</span>
                      <span>{formatDate(sub.submitted_at)}</span>
                    </div>
                  </div>

                  {sub.admin_note && (
                    <div className="p-2 rounded-lg bg-orange-50/80 border border-orange-100 text-[11px] text-orange-900">
                      <strong>Admin Note:</strong> {sub.admin_note}
                    </div>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="p-3 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between gap-2">
                  {sub.status === 'PENDING' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setApprovingSub(sub);
                          setAdminNote('');
                          setTargetPosition('');
                          setIsCustomAlbum(false);
                          setCustomAlbumTitle('');
                          const cat = (sub.category || '').toLowerCase();
                          const matched = existingAlbums.find(a => ((a && a.title) || a || '').toLowerCase() === cat);
                          const chosen = matched || existingAlbums[0];
                          if (chosen) {
                            const title = chosen.title || (typeof chosen === 'string' ? chosen : 'Elder Care & Daily Living');
                            const id = chosen.id ? String(chosen.id) : '';
                            setTargetAlbum(title);
                            setSelectedAlbumId(id);
                          } else {
                            setTargetAlbum(sub.category || 'Daily Life');
                            setSelectedAlbumId('');
                          }
                        }}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center space-x-1 transition-colors cursor-pointer shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingSub(sub);
                          setRejectNote('Does not meet publication guidelines.');
                        }}
                        className="flex-1 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center space-x-1 transition-colors cursor-pointer border border-rose-200"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  ) : (
                    <div className="text-[11px] text-gray-500 font-medium italic">
                      Reviewed on {formatDate(sub.reviewed_at || sub.submitted_at)}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeletingSubId(sub.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                    title="Permanently Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Approve Modal */}
      {approvingSub && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2 text-emerald-700 font-bold">
                <CheckCircle2 className="w-5 h-5" />
                <h4 className="text-base">Approve & Publish to Gallery</h4>
              </div>
              <button onClick={() => setApprovingSub(null)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-orange-50/70 border border-orange-200 rounded-2xl flex items-center justify-between text-xs">
              <div>
                <span className="text-gray-500 block text-[10px] font-bold uppercase">Tracking Reference Number</span>
                <span className="font-mono font-extrabold text-orange-700 text-sm">#{approvingSub.tracking_number || approvingSub.id}</span>
              </div>
              <span className="px-2 py-0.5 bg-orange-200 text-orange-800 rounded text-[10px] font-bold uppercase">Assigned on Upload</span>
            </div>

            <p className="text-xs text-gray-600">
              You are approving submission <strong>#{approvingSub.tracking_number || approvingSub.id}</strong> ("{approvingSub.caption}") from <strong>{approvingSub.submitter_name}</strong>.
            </p>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700 flex items-center justify-between">
                <span>Gallery Position Order (Optional)</span>
                <span className="text-[10px] text-gray-400 font-normal">e.g. 1 = Top Spot in Album</span>
              </label>
              <input
                type="number"
                min="1"
                value={targetPosition}
                onChange={e => setTargetPosition(e.target.value)}
                placeholder="Leave blank for automatic next position"
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:border-orange-500 outline-none font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 flex items-center justify-between">
                <span>Target Gallery Album</span>
                <span className="text-[10px] text-gray-400 font-normal">({existingAlbums.length} active albums)</span>
              </label>
              <select
                value={isCustomAlbum ? '__NEW__' : (selectedAlbumId || targetAlbum)}
                onChange={e => {
                  if (e.target.value === '__NEW__') {
                    setIsCustomAlbum(true);
                    setCustomAlbumTitle('');
                  } else {
                    setIsCustomAlbum(false);
                    const match = existingAlbums.find(a => String(a.id) === e.target.value || a.title === e.target.value);
                    if (match) {
                      setSelectedAlbumId(String(match.id));
                      setTargetAlbum(match.title);
                    } else {
                      setTargetAlbum(e.target.value);
                    }
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:border-orange-500 outline-none bg-white font-semibold text-gray-800 cursor-pointer shadow-sm"
              >
                {existingAlbums.map(alb => (
                  <option key={alb.id || alb.title} value={alb.id ? String(alb.id) : alb.title}>
                    📁 {alb.title}
                  </option>
                ))}
                <option value="__NEW__">➕ Create New Album...</option>
              </select>
            </div>

            {isCustomAlbum && (
              <div className="space-y-1 animate-in fade-in duration-150">
                <label className="block text-[11px] font-bold text-orange-700">New Album Title *</label>
                <input
                  type="text"
                  value={customAlbumTitle}
                  onChange={e => setCustomAlbumTitle(e.target.value)}
                  placeholder="Enter new album title..."
                  className="w-full px-3.5 py-2 rounded-xl border border-orange-300 text-xs focus:border-orange-500 outline-none font-medium"
                  autoFocus
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">Optional Review Note</label>
              <textarea
                rows={2}
                value={adminNote}
                onChange={e => setAdminNote(e.target.value)}
                placeholder="Verified and approved for publication..."
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:border-orange-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setApprovingSub(null)}
                disabled={isProcessing}
                className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={isProcessing}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md cursor-pointer disabled:opacity-50 flex items-center space-x-1.5"
              >
                {isProcessing ? <span>Publishing...</span> : <span>Confirm & Publish</span>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingSub && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2 text-rose-700 font-bold">
                <AlertCircle className="w-5 h-5" />
                <h4 className="text-base">Reject Media Submission</h4>
              </div>
              <button onClick={() => setRejectingSub(null)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Rejecting submission <strong>#{rejectingSub.id}</strong> from <strong>{rejectingSub.submitter_name}</strong> will keep it out of the public gallery.
            </p>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">Reason / Internal Note</label>
              <textarea
                rows={3}
                value={rejectNote}
                onChange={e => setRejectNote(e.target.value)}
                placeholder="Reason for rejecting this media..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:border-orange-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectingSub(null)}
                disabled={isProcessing}
                className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={isProcessing}
                className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md cursor-pointer disabled:opacity-50 flex items-center space-x-1.5"
              >
                {isProcessing ? <span>Rejecting...</span> : <span>Confirm Rejection</span>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingSubId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-gray-100 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-gray-900 text-base">Permanently Delete Submission?</h4>
            <p className="text-xs text-gray-500">
              This will remove the file from storage and remove record #{deletingSubId}. This action cannot be undone.
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSubId(null)}
                className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isProcessing}
                className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Preview Modal */}
      {previewMedia && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative max-w-3xl w-full bg-gray-950 rounded-3xl overflow-hidden border border-gray-800 shadow-2xl flex flex-col">
            <button
              onClick={() => setPreviewMedia(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex-1 flex items-center justify-center bg-black min-h-[320px] max-h-[70vh]">
              {previewMedia.media_type === 'video' ? (
                <video src={getPreviewFileUrl(previewMedia)} controls autoPlay className="max-h-[70vh] w-full object-contain" />
              ) : (
                <img loading="lazy" decoding="async" src={getPreviewFileUrl(previewMedia)} alt={previewMedia.caption} className="max-h-[70vh] w-full object-contain" />
              )}
            </div>
            <div className="p-4 bg-gray-900 text-white text-xs flex items-center justify-between border-t border-gray-800">
              <div>
                <strong className="text-sm block">{previewMedia.caption}</strong>
                <span className="text-gray-400">By {previewMedia.submitter_name} • {previewMedia.category}</span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-orange-500 text-white font-bold text-[10px] uppercase">
                {previewMedia.status}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Unified into DonationsTab ──
function DonationVerificationTab(props) {
  return <DonationsTab isAdmin={true} {...props} />;
}


// ── Annadaan & Meal Sponsorships Admin Tab ────────────────────────────────────
function AnnadaanAdminTab({ showToast }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    donor_name: '',
    donor_phone: '',
    donor_email: '',
    booking_date: new Date().toISOString().slice(0, 10),
    meal_type: 'lunch',
    amount: 5000,
    occasion: 'In-Person Cash Seva',
    in_honor_of: '',
    special_notes: ''
  });

  const loadBookings = useCallback(() => {
    setLoading(true);
    mealApi.getAllAdmin()
      .then(res => {
        if (res?.bookings) setBookings(res.bookings);
        setLoading(false);
      })
      .catch(err => {
        showToast?.(err.message || 'Error loading Annadaan records', 'error');
        setLoading(false);
      });
  }, [showToast]);

  useEffect(() => { loadBookings(); }, [loadBookings]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    try {
      await mealApi.createManualAdmin(manualForm);
      showToast?.('Offline Annadaan seva recorded successfully!', 'success');
      setShowManualModal(false);
      setManualForm({
        donor_name: '',
        donor_phone: '',
        donor_email: '',
        booking_date: new Date().toISOString().slice(0, 10),
        meal_type: 'lunch',
        amount: 5000,
        occasion: 'In-Person Cash Seva',
        in_honor_of: '',
        special_notes: ''
      });
      loadBookings();
    } catch (err) {
      showToast?.(err.message || 'Failed to record Annadaan', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this Annadaan meal booking permanently?')) return;
    try {
      await mealApi.deleteAdmin(id);
      showToast?.('Annadaan booking removed.', 'info');
      loadBookings();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const filtered = bookings.filter(b => {
    const q = search.toLowerCase();
    return (
      (b.donor_name || '').toLowerCase().includes(q) ||
      (b.booking_date || '').toLowerCase().includes(q) ||
      (b.occasion || '').toLowerCase().includes(q) ||
      (b.in_honor_of || '').toLowerCase().includes(q) ||
      (b.meal_label || '').toLowerCase().includes(q)
    );
  });

  const totalRaised = bookings.filter(b => b.payment_status === 'paid').reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const paidCount = bookings.filter(b => b.payment_status === 'paid').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="text-xl font-extrabold text-gray-900 font-serif-display">Annadaan & Meal Sponsorships</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">
              {paidCount} Confirmed Meals
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">Manage public meal sponsorships, donor dedications, and in-person cash Annadaan seva.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowManualModal(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Record Offline Annadaan</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-orange-50/70 border border-orange-200/80 rounded-2xl">
          <span className="text-[11px] font-bold text-orange-800 uppercase tracking-wider block">Total Annadaan Funds</span>
          <span className="text-xl font-extrabold text-orange-950 mt-1 block">₹{totalRaised.toLocaleString('en-IN')}</span>
          <span className="text-[10px] text-orange-700 mt-0.5 block">100% utilized for senior citizen nutrition</span>
        </div>
        <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">Sponsored Meals</span>
          <span className="text-xl font-extrabold text-emerald-950 mt-1 block">{paidCount} Days Served</span>
          <span className="text-[10px] text-emerald-700 mt-0.5 block">Breakfast, Lunch & Full Day Thali</span>
        </div>
        <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">Elders Fed Per Meal</span>
          <span className="text-xl font-extrabold text-amber-950 mt-1 block">80+ Senior Citizens</span>
          <span className="text-[10px] text-amber-700 mt-0.5 block">Akurdi & Kalhat Maval Sanctuaries</span>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by donor name, date, occasion, or in honor of..."
          className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:border-orange-500 outline-none"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-12 text-gray-400 text-xs font-semibold">Loading Annadaan records...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-2xl text-gray-400 text-xs">
          No meal sponsorship records found.
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-200 rounded-2xl">
          <table className="w-full text-left text-xs text-gray-700">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Meal Date</th>
                <th className="py-3 px-4">Seva Meal Type</th>
                <th className="py-3 px-4">Donor & Dedication</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-orange-50/30 transition-colors">
                  <td className="py-3 px-4 font-bold text-gray-900 whitespace-nowrap">
                    {b.booking_date}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-orange-950 block">{b.meal_label}</span>
                    <span className="text-[10px] text-gray-400">{b.meal_type}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-gray-900 block">
                      {b.is_anonymous ? 'A Devoted Well-Wisher' : b.donor_name}
                    </span>
                    <span className="text-[11px] text-orange-700 block">
                      {b.occasion || 'Blessing'}{b.in_honor_of ? ` · For: ${b.in_honor_of}` : ''}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[11px] text-gray-500">
                    <div>{b.donor_phone || '-'}</div>
                    <div className="truncate max-w-[140px]">{b.donor_email || '-'}</div>
                  </td>
                  <td className="py-3 px-4 font-extrabold text-gray-900">
                    ₹{Number(b.amount).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      b.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {b.payment_status?.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Manual Booking Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-orange-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-extrabold text-gray-900 text-base">Record In-Person / Cash Annadaan</h4>
              <button onClick={() => setShowManualModal(false)} className="p-1 text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleManualSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-0.5">Donor Name *</label>
                <input
                  type="text"
                  required
                  value={manualForm.donor_name}
                  onChange={(e) => setManualForm({ ...manualForm, donor_name: e.target.value })}
                  placeholder="e.g. Shri Rajesh & Sunita Kulkarni"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-0.5">Phone Number</label>
                  <input
                    type="text"
                    value={manualForm.donor_phone}
                    onChange={(e) => setManualForm({ ...manualForm, donor_phone: e.target.value })}
                    placeholder="9822000000"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-0.5">Booking Date *</label>
                  <input
                    type="date"
                    required
                    value={manualForm.booking_date}
                    onChange={(e) => setManualForm({ ...manualForm, booking_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-0.5">Meal Type *</label>
                  <select
                    value={manualForm.meal_type}
                    onChange={(e) => setManualForm({ ...manualForm, meal_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500 font-semibold"
                  >
                    <option value="breakfast">Breakfast (₹2,500)</option>
                    <option value="lunch">Full Lunch (₹5,000)</option>
                    <option value="dinner">Dinner (₹3,500)</option>
                    <option value="full_day">Full Day (₹11,000)</option>
                    <option value="special_feast">Special Sweet Feast (₹15,000)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-0.5">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={manualForm.amount}
                    onChange={(e) => setManualForm({ ...manualForm, amount: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500 font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-0.5">Occasion / Dedication</label>
                <input
                  type="text"
                  value={manualForm.occasion}
                  onChange={(e) => setManualForm({ ...manualForm, occasion: e.target.value })}
                  placeholder="e.g. Birthday Celebration / Punya Tithi"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-0.5">In Honor / Memory Of</label>
                <input
                  type="text"
                  value={manualForm.in_honor_of}
                  onChange={(e) => setManualForm({ ...manualForm, in_honor_of: e.target.value })}
                  placeholder="e.g. Late Smt. Saraswati Devi"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  ✓ Record Offline Annadaan
                </button>
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export const DashboardPage = ({ showToast, defaultTab }) => {
  useSEO('Admin Dashboard', 'Private administrative management portal for Vriddhanand Ashram NGO.', { noindex: true });
  const navigate = useNavigate();
  const { user, logout, isAdmin, isAuthenticated, loading } = useAuth();
  const [activeTab, setActiveTab] = useState(defaultTab || (isAdmin ? 'overview' : 'history'));
  const [pendingMediaCount, setPendingMediaCount] = useState(0);
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);

  const fetchPendingReviewsCount = useCallback(() => {
    if (!isAdmin) return;
    reviewsApi.getAll('pending')
      .then(res => {
        setPendingReviewsCount((res.reviews || []).length);
      })
      .catch(() => {});
  }, [isAdmin]);

  const fetchPendingMediaCount = useCallback(() => {
    if (!isAdmin) return;
    mediaSubmissionsApi.getAdminSubmissions('PENDING')
      .then(res => {
        setPendingMediaCount((res.submissions || []).length);
      })
      .catch(() => {});
  }, [isAdmin]);

  useEffect(() => {
    fetchPendingMediaCount();
    fetchPendingReviewsCount();
  }, [fetchPendingMediaCount, activeTab]);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        navigate('/login');
      } else if (!isAdmin) {
        navigate('/dashboard');
      }
    }
  }, [loading, isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab]);

  if (loading || !isAuthenticated || !isAdmin) return null;

  // 2. Streamlined Sidebar Consolidated Groups
  const adminGroups = [
    {
      group: 'Overview',
      items: [
        { id: 'overview', label: 'Dashboard & Metrics', Icon: BarChart3 }
      ]
    },
    {
      group: 'Financials',
      items: [
        { id: 'donations', label: 'Donations & Receipts', Icon: Wallet },
        { id: 'annadaan', label: 'Annadaan (Meal Bookings)', Icon: Heart }
      ]
    },
    {
      group: 'Management',
      items: [
        { id: 'volunteers', label: 'Volunteer Applications', Icon: Users },
        { id: 'registrations', label: 'Elder Admissions', Icon: FileSignature },
        { id: 'locations', label: 'Campus Locations', Icon: MapPin }
      ]
    },
    {
      group: 'Content & CMS',
      items: [
        { id: 'gallery', label: 'Photo & Video Albums', Icon: Camera },
        { id: 'media-approvals', label: 'Submitted Media', Icon: CloudUpload, badge: pendingMediaCount },
        { id: 'reviews', label: 'Visitor Reflections', Icon: MessageSquare, badge: pendingReviewsCount },
        { id: 'messages', label: 'Contact Messages', Icon: MessageSquare },
        { id: 'users', label: 'Registered Users', Icon: User },
        { id: 'audit', label: 'Security Trail', Icon: Shield }
      ]
    }
  ];

  const userGroups = [
    {
      group: 'Donor Portal',
      items: [
        { id: 'history', label: 'My Donations', Icon: Heart }
      ]
    }
  ];

  const sidebarGroups = isAdmin ? adminGroups : userGroups;

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col font-sans selection:bg-orange-500 selection:text-white">
      
      {/* 1. Slim Top Header */}
      <header className="bg-white border-b border-gray-200/80 sticky top-0 z-40 px-4 sm:px-6 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link to="/" className="flex items-center space-x-2">
            <img loading="lazy" decoding="async" src={logo} alt="Vriddhanand Ashram" className="h-8 w-auto" />
          </Link>
          <span className="text-gray-300">|</span>
          <div className="flex items-center space-x-1.5">
            <span className="text-xs font-bold text-gray-900">Admin Console</span>
            <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-bold">v2.0</span>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/"
            className="hidden sm:flex items-center space-x-1 px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:text-orange-600 hover:border-orange-300 text-xs font-semibold transition-all"
          >
            <span>Public Website</span>
            <ExternalLink className="w-3 h-3" />
          </Link>

          <div className="flex items-center space-x-2.5 pl-3 border-l border-gray-200">
            <div className="w-8 h-8 rounded-full bg-orange-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div className="text-left text-xs leading-tight">
              <div className="font-bold text-gray-900 truncate max-w-[150px] sm:max-w-[200px] flex items-center space-x-1">
                <span>{user?.name || 'Administrator'}</span>
                <span className="hidden sm:inline-block px-1.5 py-0.2 rounded bg-orange-100 text-orange-800 text-[9px] font-extrabold uppercase">
                  {user?.role || 'Admin'}
                </span>
              </div>
              <div className="text-[10px] text-gray-500 font-mono truncate max-w-[150px] sm:max-w-[200px]">
                {user?.email || 'admin@ashram.local'}
              </div>
            </div>
            <button
              onClick={() => { logout(); navigate('/'); showToast?.('Signed out cleanly.', 'info'); }}
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer ml-1"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* 2. Streamlined Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200/80 p-3 space-y-5">
            {sidebarGroups.map((grp) => (
              <div key={grp.group} className="space-y-1">
                <div className="px-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  {grp.group}
                </div>
                <div className="space-y-0.5">
                  {grp.items.map(({ id, label, Icon, badge }) => {
                    const isActive = activeTab === id;
                    return (
                      <button
                        key={id}
                        onClick={() => setActiveTab(id)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                          isActive
                            ? 'bg-orange-500 text-white font-bold shadow-sm'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                          <span>{label}</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          {badge > 0 && (
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              isActive ? 'bg-white text-orange-600' : 'bg-orange-100 text-orange-800'
                            }`}>
                              {badge}
                            </span>
                          )}
                          {isActive && <ChevronRight className="w-3.5 h-3.5 text-white" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* 5. Main Content Panel */}
        <main className="lg:col-span-9 bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 min-h-[600px]">
          {activeTab === 'overview' && <OverviewTab setActiveTab={setActiveTab} showToast={showToast} />}
          {activeTab === 'gallery' && <AddGalleryTab showToast={showToast} setActiveTab={setActiveTab} pendingMediaCount={pendingMediaCount} />}
          {activeTab === 'locations' && <LocationsTab showToast={showToast} />}
          {(activeTab === 'donations' || activeTab === 'history') && <DonationsTab isAdmin={isAdmin} showToast={showToast} />}
          {activeTab === 'annadaan' && <AnnadaanAdminTab showToast={showToast} />}
          {activeTab === 'donation-verification' && <DonationsTab isAdmin={isAdmin} showToast={showToast} />}
          {activeTab === 'media-approvals' && <MediaApprovalsTab showToast={showToast} onUpdate={fetchPendingMediaCount} />}
          {activeTab === 'volunteers' && <VolunteersTab showToast={showToast} />}
          {activeTab === 'registrations' && <RegistrationsTab showToast={showToast} />}
          {activeTab === 'messages' && <ContactMessagesTab showToast={showToast} />}
          {activeTab === 'reviews' && <ReviewsTab showToast={showToast} onUpdate={fetchPendingReviewsCount} />}
          {activeTab === 'users' && <UsersTab showToast={showToast} />}
          {activeTab === 'audit' && <AuditLogsTab showToast={showToast} />}
        </main>

      </div>
    </div>
  );
};
