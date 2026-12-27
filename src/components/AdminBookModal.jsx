import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Upload, Image as ImageIcon } from 'lucide-react';
import { api } from '../lib/api.js';
import { COVER_PRESETS } from '../lib/format.js';
import BookCover from './BookCover.jsx';

const EMPTY = {
  title: '',
  subtitle: '',
  author: '',
  category: 'Fiction',
  isbn: '',
  publisher: '',
  year: new Date().getFullYear(),
  pages: 260,
  language: 'English',
  condition: 'New',
  featured: false,
  rating: 4.8,
  cover_palette: COVER_PRESETS[0],
  cover_url: '',
  description: '',
  physical_available: true,
  physical_stock: 5,
  physical_buy_price: 25,
  physical_rent_7d: 5,
  physical_rent_14d: 8,
  physical_rent_30d: 12,
  digital_available: true,
  digital_buy_price: 15,
  digital_rent_7d: 3,
  digital_rent_14d: 5,
  digital_rent_30d: 8,
  chapters: [
    {
      title: 'Chapter 1: Opening Pages',
      is_preview: true,
      content: 'Write or paste the free preview chapter here so readers can sample your book before renting or buying.',
    },
  ],
};

export default function AdminBookModal({ open, book, onClose, onSaved, toast }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('details'); // details | pricing | chapters

  useEffect(() => {
    if (!open) return;
    setActiveTab('details');
    if (book) {
      setForm({
        ...EMPTY,
        ...book,
        cover_palette: book.cover_palette || COVER_PRESETS[0],
        chapters: [],
      });
      // Fetch existing chapters
      api
        .readBook(book.id)
        .then((res) => {
          setForm((prev) => ({
            ...prev,
            chapters:
              res.chapters?.length > 0
                ? res.chapters.map((c) => ({
                    title: c.title,
                    is_preview: Boolean(c.is_preview),
                    content: c.content || '',
                  }))
                : [],
          }));
        })
        .catch(() => {});
    } else {
      setForm(EMPTY);
    }
  }, [open, book]);

  if (!open) return null;

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setUploading(true);
      try {
        const res = await api.uploadCover(file.name, reader.result);
        set('cover_url', res.url);
        toast('Cover image uploaded.', 'success');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (book) {
        await api.updateBook(book.id, form);
        toast(`Updated "${form.title}".`, 'success');
      } else {
        await api.createBook(form);
        toast(`Added "${form.title}" to your shelf.`, 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1C18]/55 backdrop-blur-[2px]">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-[#FAF7F2] border border-[#E5DCCD] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E5DCCD] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#1F1C18]">
              {book ? 'Edit Book' : 'Add New Book'}
            </h2>
            <p className="text-xs text-[#665E52]">Manage cover, stock, buy/rent pricing, and readable chapters.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#665E52] hover:bg-[#EAE2D4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-6 bg-white border-b border-[#EAE2D4] flex gap-2">
          {[
            { id: 'details', label: '1. Book Details & Cover' },
            { id: 'pricing', label: '2. Stock & Buy / Rent Pricing' },
            { id: 'chapters', label: `3. eBook Chapters (${form.chapters.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === t.id
                  ? 'border-[#9E4A35] text-[#1F1C18]'
                  : 'border-transparent text-[#665E52] hover:text-[#1F1C18]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'details' && (
            <div className="grid md:grid-cols-12 gap-6">
              <div className="md:col-span-4 space-y-3">
                <div className="max-w-[190px] mx-auto">
                  <BookCover
                    title={form.title || 'Untitled Book'}
                    author={form.author || 'Author Name'}
                    category={form.category}
                    palette={form.cover_palette}
                    coverUrl={form.cover_url}
                    size="md"
                  />
                </div>
                <div className="text-center">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DCD2C1] hover:border-[#9E4A35] text-xs font-medium cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload cover image'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFileUpload} />
                  </label>
                  {form.cover_url && (
                    <button
                      type="button"
                      onClick={() => set('cover_url', '')}
                      className="block mx-auto mt-1.5 text-[11px] text-[#9E4A35] hover:underline cursor-pointer"
                    >
                      Use typographic cover instead
                    </button>
                  )}
                </div>

                {!form.cover_url && (
                  <div>
                    <div className="text-[11px] font-medium text-[#665E52] mb-1.5">Jacket color preset</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {COVER_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => set('cover_palette', preset)}
                          className={`h-8 rounded-md border cursor-pointer ${
                            form.cover_palette?.bg === preset.bg ? 'ring-2 ring-[#1F1C18]' : 'border-black/10'
                          }`}
                          style={{ backgroundColor: preset.bg }}
                          title={preset.name}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-[#665E52] mb-1">Or paste image URL</label>
                  <div className="relative">
                    <ImageIcon className="w-3.5 h-3.5 text-[#8D8272] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={form.cover_url}
                      onChange={(e) => set('cover_url', e.target.value)}
                      placeholder="https://..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-white border border-[#DCD2C1] text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-8 space-y-3.5">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">Title *</label>
                    <input
                      required
                      value={form.title}
                      onChange={(e) => set('title', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">Author *</label>
                    <input
                      required
                      value={form.author}
                      onChange={(e) => set('author', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#524A3F] mb-1">Subtitle</label>
                  <input
                    value={form.subtitle}
                    onChange={(e) => set('subtitle', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">Category</label>
                    <input
                      value={form.category}
                      onChange={(e) => set('category', e.target.value)}
                      placeholder="Fiction, Design..."
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">Condition</label>
                    <select
                      value={form.condition}
                      onChange={(e) => set('condition', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                    >
                      <option>New</option>
                      <option>Like New</option>
                      <option>Good</option>
                      <option>Vintage</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">Year</label>
                    <input
                      type="number"
                      value={form.year}
                      onChange={(e) => set('year', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">Publisher</label>
                    <input
                      value={form.publisher}
                      onChange={(e) => set('publisher', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">ISBN</label>
                    <input
                      value={form.isbn}
                      onChange={(e) => set('isbn', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">Pages</label>
                    <input
                      type="number"
                      value={form.pages}
                      onChange={(e) => set('pages', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#524A3F] mb-1">Synopsis / Description</label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => set('description', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCD2C1] text-sm"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-[#1F1C18] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.featured)}
                    onChange={(e) => set('featured', e.target.checked)}
                    className="accent-[#9E4A35]"
                  />
                  Feature this book on the storefront hero
                </label>
              </div>
            </div>
          )}

          {activeTab === 'pricing' && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Physical */}
              <div className="p-5 rounded-xl bg-white border border-[#E5DCCD] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-editorial text-xl font-medium text-[#1F1C18]">Physical Print Copy</h3>
                    <p className="text-xs text-[#665E52]">Tracked inventory from your shelf</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(form.physical_available)}
                    onChange={(e) => set('physical_available', e.target.checked)}
                    className="w-4 h-4 accent-[#9E4A35]"
                  />
                </div>

                <div className={`space-y-3 ${form.physical_available ? '' : 'opacity-40 pointer-events-none'}`}>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#524A3F] mb-1">Copies in stock</label>
                      <input
                        type="number"
                        min={0}
                        value={form.physical_stock}
                        onChange={(e) => set('physical_stock', Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#524A3F] mb-1">Buy price (₹)</label>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        value={form.physical_buy_price}
                        onChange={(e) => set('physical_buy_price', Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-[#524A3F] mb-1">Rent 7d (₹)</label>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        value={form.physical_rent_7d}
                        onChange={(e) => set('physical_rent_7d', Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#524A3F] mb-1">Rent 14d (₹)</label>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        value={form.physical_rent_14d}
                        onChange={(e) => set('physical_rent_14d', Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#524A3F] mb-1">Rent 30d (₹)</label>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        value={form.physical_rent_30d}
                        onChange={(e) => set('physical_rent_30d', Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Digital */}
              <div className="p-5 rounded-xl bg-white border border-[#E5DCCD] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-editorial text-xl font-medium text-[#1F1C18]">Digital eBook</h3>
                    <p className="text-xs text-[#665E52]">Instant reading in the browser</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(form.digital_available)}
                    onChange={(e) => set('digital_available', e.target.checked)}
                    className="w-4 h-4 accent-[#2F5241]"
                  />
                </div>

                <div className={`space-y-3 ${form.digital_available ? '' : 'opacity-40 pointer-events-none'}`}>
                  <div>
                    <label className="block text-xs font-medium text-[#524A3F] mb-1">Buy eBook price (₹)</label>
                    <input
                      type="number"
                      step="1"
                      min={0}
                      value={form.digital_buy_price}
                      onChange={(e) => set('digital_buy_price', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-[#524A3F] mb-1">Use 7d (₹)</label>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        value={form.digital_rent_7d}
                        onChange={(e) => set('digital_rent_7d', Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#524A3F] mb-1">Use 14d (₹)</label>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        value={form.digital_rent_14d}
                        onChange={(e) => set('digital_rent_14d', Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#524A3F] mb-1">Use 30d (₹)</label>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        value={form.digital_rent_30d}
                        onChange={(e) => set('digital_rent_30d', Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'chapters' && (
            <div className="space-y-4">
              {form.chapters.map((ch, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-white border border-[#E5DCCD] space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <input
                      value={ch.title}
                      onChange={(e) => {
                        const next = [...form.chapters];
                        next[idx] = { ...ch, title: e.target.value };
                        set('chapters', next);
                      }}
                      placeholder={`Chapter ${idx + 1} title`}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#DCD2C1] text-sm font-medium"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#2F5241] font-medium whitespace-nowrap cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(ch.is_preview)}
                        onChange={(e) => {
                          const next = [...form.chapters];
                          next[idx] = { ...ch, is_preview: e.target.checked };
                          set('chapters', next);
                        }}
                        className="accent-[#2F5241]"
                      />
                      Free preview
                    </label>
                    <button
                      type="button"
                      onClick={() => set('chapters', form.chapters.filter((_, i) => i !== idx))}
                      className="p-1.5 text-[#8D8272] hover:text-[#9E4A35] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={ch.content}
                    onChange={(e) => {
                      const next = [...form.chapters];
                      next[idx] = { ...ch, content: e.target.value };
                      set('chapters', next);
                    }}
                    placeholder="Chapter text (separate paragraphs with blank lines)..."
                    className="w-full px-3 py-2 rounded-lg border border-[#DCD2C1] text-sm"
                  />
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    set('chapters', [
                      ...form.chapters,
                      { title: `Chapter ${form.chapters.length + 1}`, is_preview: false, content: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-dashed border-[#C5B9A6] hover:border-[#9E4A35] text-sm font-medium text-[#1F1C18] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add blank chapter
                </button>

                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5ECE7] border border-[#C6D7CC] hover:border-[#2F5241] text-sm font-medium text-[#2F5241] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload .txt / .md chapter file
                  <input
                    type="file"
                    accept=".txt,.md,text/plain,text/markdown"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const rawName = file.name.replace(/\.(txt|md)$/i, '').replace(/[-_]+/g, ' ').trim();
                        const chTitle = rawName || `Chapter ${form.chapters.length + 1}`;
                        set('chapters', [
                          ...form.chapters,
                          {
                            title: chTitle,
                            is_preview: form.chapters.length === 0,
                            content: String(reader.result || ''),
                          },
                        ]);
                        toast(`Imported chapter from "${file.name}".`, 'success');
                      };
                      reader.readAsText(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white border-t border-[#E5DCCD] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#DCD2C1] text-sm font-medium text-[#524A3F] hover:bg-[#FAF7F2] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 rounded-lg bg-[#9E4A35] hover:bg-[#823927] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : book ? 'Save changes' : 'Add book to shelf'}
          </button>
        </div>
      </form>
    </div>
  );
}
