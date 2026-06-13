"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  currentPage: number;
  total: number;
  limit: number;
}

export default function Pagination({ currentPage, total, limit }: Props) {
  const searchParams = useSearchParams();
  const totalPages = Math.ceil(total / limit);

  const createPageUrl = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    return `?${params.toString()}`;
  };

  const pages: number[] = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  for (let i = start; i <= end; i++) pages.push(i);

  const from = (currentPage - 1) * limit + 1;
  const to = Math.min(currentPage * limit, total);

  const btnBase =
    "inline-flex items-center justify-center h-[38px] min-w-[38px] px-2.5 border border-gray-200 rounded-lg text-sm transition-all duration-150 select-none";
  const btnDefault =
    "bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-300";
  const btnActive = "bg-red-500 text-white border-red-500 font-medium";
  const btnNav =
    "gap-1 px-3.5 text-gray-500 hover:text-gray-800 hover:bg-gray-50 hover:border-gray-300";
  const btnDisabled = "opacity-35 pointer-events-none";

  return (
    <div className="flex mt-8! flex-col items-center gap-2 py-8">
      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        {/* Prev */}
        {currentPage > 1 ? (
          <Link
            href={createPageUrl(currentPage - 1)}
            className={`${btnBase} ${btnNav} px-4`}
          >
            <ChevronLeft size={15} />
          </Link>
        ) : (
          <span className={`${btnBase} ${btnNav} ${btnDisabled}`}>
            <ChevronLeft size={15} />
            Prev
          </span>
        )}

        {/* First */}
        {start > 1 && (
          <>
            <Link
              href={createPageUrl(1)}
              className={`${btnBase} ${btnDefault}`}
            >
              1
            </Link>
            {start > 2 && (
              <span className="text-gray-400 text-sm px-0.5">···</span>
            )}
          </>
        )}

        {/* Pages */}
        {pages.map((page) => (
          <Link
            key={page}
            href={createPageUrl(page)}
            className={`${btnBase} ${page === currentPage ? btnActive : btnDefault}`}
          >
            {page}
          </Link>
        ))}

        {/* Last */}
        {end < totalPages && (
          <>
            {end < totalPages - 1 && (
              <span className="text-gray-400 text-sm px-0.5">···</span>
            )}
            <Link
              href={createPageUrl(totalPages)}
              className={`${btnBase} ${btnDefault}`}
            >
              {totalPages}
            </Link>
          </>
        )}

        {/* Next */}
        {currentPage < totalPages ? (
          <Link
            href={createPageUrl(currentPage + 1)}
            className={`${btnBase} ${btnNav}`}
          >
            <ChevronRight size={15} />
          </Link>
        ) : (
          <span className={`${btnBase} ${btnNav} ${btnDisabled}`}>
            <ChevronRight size={15} />
          </span>
        )}
      </div>

      {/* Info */}
      <p className="text-xs text-gray-400">
        Showing {from}–{to} of {total} channels
      </p>
    </div>
  );
}
