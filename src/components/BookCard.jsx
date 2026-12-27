import React from 'react';
import { Tablet, Package, Star } from 'lucide-react';
import BookCover from './BookCover.jsx';
import { formatPrice, lowestBuyPrice, lowestUsePrice } from '../lib/format.js';

export default function BookCard({ book, onOpen }) {
  const buyFrom = lowestBuyPrice(book);
  const useFrom = lowestUsePrice(book);
  const printInStock = book.physical_available && book.physical_stock > 0;
  const lowStock = printInStock && book.physical_stock <= 2;

  return (
    <article
      onClick={() => onOpen(book)}
      className="group flex flex-col cursor-pointer h-full"
    >
      {/* Cover stage */}
      <div className="relative rounded-xl bg-[#F2ECE1] p-5 sm:p-6 flex items-center justify-center border border-[#E8DFD1] group-hover:border-[#D4C7B2] transition-colors">
        <div className="w-[74%] max-w-[172px]">
          <BookCover
            title={book.title}
            author={book.author}
            category={book.category}
            palette={book.cover_palette}
            coverUrl={book.cover_url}
            size="md"
          />
        </div>

        {/* Status badge */}
        <div className="absolute top-3 left-3 flex flex-col gap-1">
          {lowStock && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FBF1E3] text-[#9A5B1F] border border-[#EED3AC]">
              Only {book.physical_stock} left
            </span>
          )}
          {!printInStock && book.digital_available && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E5ECE7] text-[#2F5241] border border-[#C6D7CC]">
              eBook ready
            </span>
          )}
          {!printInStock && !book.digital_available && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F4E7E4] text-[#8E3524] border border-[#E4C2BB]">
              Out of stock
            </span>
          )}
        </div>

        {/* Rating pill */}
        <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/85 backdrop-blur-sm text-[11px] font-medium text-[#1F1C18] border border-[#E5DCCD]">
          <Star className="w-3 h-3 fill-[#C88A3B] text-[#C88A3B]" />
          <span>{Number(book.rating || 4.7).toFixed(1)}</span>
        </div>
      </div>

      {/* Metadata */}
      <div className="pt-3.5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#665E52] uppercase tracking-[0.08em] font-medium">
          <span className="truncate">{book.category}</span>
          <span className="flex items-center gap-1.5 shrink-0 normal-case tracking-normal">
            {book.physical_available && (
              <span className="inline-flex items-center gap-0.5" title="Physical book available">
                <Package className="w-3 h-3" />
                Print
              </span>
            )}
            {book.digital_available && (
              <span className="inline-flex items-center gap-0.5 text-[#2F5241]" title="Digital eBook & preview">
                <Tablet className="w-3 h-3" />
                eBook
              </span>
            )}
          </span>
        </div>

        <h3 className="mt-1 font-editorial text-[19px] leading-[1.22] font-medium text-[#1F1C18] group-hover:text-[#9E4A35] transition-colors line-clamp-2">
          {book.title}
        </h3>
        <p className="mt-0.5 text-sm text-[#665E52] truncate">{book.author}</p>

        {/* Dual pricing: Use vs Buy */}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[#EAE2D4] text-sm">
          <div>
            <span className="block text-[10px] uppercase tracking-[0.08em] text-[#7A7063]">Use / Rent</span>
            <span className="font-semibold text-[#2F5241]">
              {useFrom !== null ? `from ${formatPrice(useFrom)}` : '—'}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[10px] uppercase tracking-[0.08em] text-[#7A7063]">Buy</span>
            <span className="font-semibold text-[#1F1C18]">
              {buyFrom !== null ? `from ${formatPrice(buyFrom)}` : '—'}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
