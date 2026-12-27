import React, { useEffect, useState, useCallback } from 'react';
import { Search, SlidersHorizontal, ArrowRight, BookOpen, Repeat, Sparkles, X } from 'lucide-react';
import { api } from '../lib/api.js';
import BookCover from '../components/BookCover.jsx';
import BookCard from '../components/BookCard.jsx';

export default function Home({ navigate }) {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [format, setFormat] = useState('');
  const [availability, setAvailability] = useState('');
  const [sort, setSort] = useState('featured');

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getBooks({ search, category, format, availability, sort });
      setBooks(res.books);
      setCategories(res.categories);
      if (!search && category === 'All' && !format && !availability && sort === 'featured') {
        setFeatured(res.books.filter((b) => b.featured).slice(0, 3));
      }
    } finally {
      setLoading(false);
    }
  }, [search, category, format, availability, sort]);

  useEffect(() => {
    const t = setTimeout(loadBooks, 160);
    return () => clearTimeout(t);
  }, [loadBooks]);

  const hasFilters = Boolean(search || category !== 'All' || format || availability || sort !== 'featured');

  const scrollToCatalog = () => {
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[#E5DCCD] bg-[#F4EFE5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-[#DFD5C3] text-xs font-medium text-[#665E52] mb-5">
                <Sparkles className="w-3.5 h-3.5 text-[#9E4A35]" />
                <span>Direct from our shelf · Physical & Digital editions</span>
              </div>
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[56px] leading-[1.06] font-medium tracking-[-0.02em] text-[#1F1C18]">
                Every book here can be <span className="italic text-[#9E4A35]">borrowed</span> or{' '}
                <span className="italic">owned.</span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#5C5348] max-w-xl leading-relaxed">
                Explore curated titles available straight from our personal stock. Pick up a print copy, rent it for a week or month, or unlock the digital edition to read immediately inside your browser.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={scrollToCatalog}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1F1C18] hover:bg-[#9E4A35] text-[#FAF7F2] text-sm font-medium transition-colors cursor-pointer"
                >
                  Browse available books
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormat('digital');
                    scrollToCatalog();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/85 hover:bg-white border border-[#D8CEBC] text-[#1F1C18] text-sm font-medium transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#2F5241]" />
                  Digital eBooks ready now
                </button>
              </div>

              {/* Clean value strip */}
              <div className="mt-9 pt-6 border-t border-[#DFD5C3] grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1F1C18] flex items-center gap-1.5">
                    <Repeat className="w-3.5 h-3.5 text-[#2F5241]" />
                    Use / Rent
                  </div>
                  <p className="mt-1 text-xs text-[#665E52]">7, 14, or 30-day passes from&nbsp;₹29</p>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1F1C18] flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#9E4A35]" />
                    Free Sample
                  </div>
                  <p className="mt-1 text-xs text-[#665E52]">Preview Chapter 1 before paying</p>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1F1C18]">
                    UPI Ready
                  </div>
                  <p className="mt-1 text-xs text-[#665E52]">GPay, PhonePe, Paytm & BHIM</p>
                </div>
              </div>
            </div>

            {/* Featured stacked covers */}
            <div className="lg:col-span-6 flex items-center justify-center lg:justify-end">
              <div className="relative flex items-end justify-center gap-3 sm:gap-5 w-full max-w-lg pt-6 pb-2">
                {featured.slice(0, 3).map((book, idx) => (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => navigate({ name: 'book', id: book.id })}
                    className={`group text-left cursor-pointer focus:outline-none transition-transform duration-300 hover:-translate-y-2 ${
                      idx === 1
                        ? 'w-[38%] -translate-y-5 z-20'
                        : idx === 0
                          ? 'w-[31%] -rotate-3 z-10'
                          : 'w-[31%] rotate-3 z-10'
                    }`}
                  >
                    <BookCover
                      title={book.title}
                      author={book.author}
                      category={book.category}
                      palette={book.cover_palette}
                      coverUrl={book.cover_url}
                      size="md"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1F1C18]">
              Available on the shelf
            </h2>
            <p className="mt-1 text-sm text-[#665E52]">
              {loading ? 'Loading collection...' : `${books.length} title${books.length === 1 ? '' : 's'} matching your view`}
            </p>
          </div>

          {/* Search input */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#7A7063] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, author, ISBN..."
              className="w-full pl-10 pr-9 py-2.5 rounded-full bg-white border border-[#DCD2C1] text-sm focus:outline-none focus:ring-2 focus:ring-[#9E4A35]/25 focus:border-[#9E4A35]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A7063] hover:text-[#1F1C18] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filters bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-6 mb-8 border-b border-[#E5DCCD]">
          {/* Category pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#1F1C18] text-[#FAF7F2]'
                    : 'bg-[#F2ECE1] text-[#5C5348] hover:bg-[#E8DFD1]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Right select filters */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7A7063] mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filter:
            </span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#DCD2C1] text-xs font-medium text-[#1F1C18] focus:outline-none focus:border-[#9E4A35] cursor-pointer"
            >
              <option value="">All formats</option>
              <option value="both">Print + eBook</option>
              <option value="physical">Physical print</option>
              <option value="digital">Digital eBook</option>
            </select>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#DCD2C1] text-xs font-medium text-[#1F1C18] focus:outline-none focus:border-[#9E4A35] cursor-pointer"
            >
              <option value="">All availability</option>
              <option value="in_stock">Ready now</option>
              <option value="physical_in_stock">Print in stock</option>
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#DCD2C1] text-xs font-medium text-[#1F1C18] focus:outline-none focus:border-[#9E4A35] cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Lowest price</option>
              <option value="price_desc">Highest price</option>
              <option value="rating">Top rated</option>
              <option value="newest">Newest</option>
              <option value="title">Title A–Z</option>
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                  setFormat('');
                  setAvailability('');
                  setSort('featured');
                }}
                className="text-xs font-medium text-[#9E4A35] hover:underline ml-1 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="rounded-xl bg-[#EAE2D4] aspect-[4/5]" />
                <div className="mt-3 h-4 bg-[#EAE2D4] rounded w-1/3" />
                <div className="mt-2 h-5 bg-[#EAE2D4] rounded w-4/5" />
                <div className="mt-1 h-4 bg-[#EAE2D4] rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="py-20 text-center rounded-2xl bg-[#F2ECE1]/60 border border-[#E5DCCD]">
            <BookOpen className="w-8 h-8 text-[#9A8E7E] mx-auto mb-3" />
            <h3 className="font-editorial text-2xl font-medium text-[#1F1C18]">No books match those filters</h3>
            <p className="mt-1 text-sm text-[#665E52]">Try clearing your search or choosing another category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onOpen={(b) => navigate({ name: 'book', id: b.id })}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
