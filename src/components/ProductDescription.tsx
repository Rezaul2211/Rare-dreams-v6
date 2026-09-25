import React, { useState, useMemo } from 'react';
import { FileText, ChevronDown, Star, Check } from 'lucide-react';
import { Product } from '../types';

interface ProductDescriptionProps {
  product: Product;
}

export const ProductDescription: React.FC<ProductDescriptionProps> = React.memo(({ product }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const rawDescription = (product?.description || '').trim();

  // Parse raw description into main text and bullet points / features
  const { mainText, bulletPoints, hasFeatures } = useMemo(() => {
    if (!rawDescription) {
      return { mainText: '', bulletPoints: [], hasFeatures: false };
    }

    const lines = rawDescription.split('\n');
    const introLines: string[] = [];
    const extractedBullets: string[] = [];
    let parsingBullets = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        if (!parsingBullets && introLines.length > 0) {
          introLines.push('');
        }
        continue;
      }

      // Check if line looks like a features header (e.g., "বিশেষ বৈশিষ্ট্য:", "Features:", "Key Features:", "বৈশিষ্ট্য:")
      const lower = line.toLowerCase();
      if (
        lower.includes('বিশেষ বৈশিষ্ট্য') ||
        lower.includes('বৈশিষ্ট্য') ||
        lower.includes('features') ||
        lower.includes('specification')
      ) {
        parsingBullets = true;
        continue;
      }

      // Check if line starts with a bullet marker (-, *, •, ✓, ✔, ▪, ▫, or 1., 2., etc.)
      const bulletMatch = line.match(/^[-*•✓✔▪▫]\s*(.+)$/) || line.match(/^\d+\.\s*(.+)$/);
      if (bulletMatch) {
        parsingBullets = true;
        extractedBullets.push(bulletMatch[1].trim());
      } else if (parsingBullets) {
        // If we are in bullets section, treat as bullet or feature item
        extractedBullets.push(line);
      } else {
        introLines.push(lines[i]);
      }
    }

    // Also include genuine product.specifications if available (Strictly filter out internal metadata starting with __ like __color_stocks)
    if (product.specifications && Array.isArray(product.specifications)) {
      product.specifications.forEach(spec => {
        if (
          spec.label && 
          !spec.label.startsWith('__') && 
          !spec.label.includes('color_stock') &&
          spec.value && 
          !spec.value.trim().startsWith('{') &&
          !spec.value.trim().startsWith('[')
        ) {
          extractedBullets.push(`${spec.label.trim()} — ${spec.value.trim()}`);
        }
      });
    }

    // Material or brand if present and not already in bullets
    if (product.material && !extractedBullets.some(b => b.toLowerCase().includes(product.material!.toLowerCase()))) {
      extractedBullets.push(`উপাদান (Material) — ${product.material}`);
    }

    const formattedMain = introLines.join('\n').trim() || rawDescription;

    return {
      mainText: formattedMain,
      bulletPoints: extractedBullets,
      hasFeatures: extractedBullets.length > 0,
    };
  }, [rawDescription, product.specifications, product.material]);

  // Content has more than 3 lines or has features
  const isLongContent = useMemo(() => {
    return hasFeatures || mainText.length > 120 || mainText.split('\n').length > 2;
  }, [hasFeatures, mainText]);

  if (!rawDescription && !hasFeatures) {
    return null;
  }

  return (
    <section 
      id="product-description-card"
      className="bg-white rounded-2xl p-4 sm:p-5 border border-[#ECE9F8] shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-3.5 transition-all duration-300 ease-in-out"
    >
      {/* Section Title Row */}
      <div 
        onClick={() => isLongContent && setIsExpanded(prev => !prev)}
        className={`flex items-center justify-between ${isLongContent ? 'cursor-pointer select-none' : ''}`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#F0EEFD] text-[#5B46E8] flex items-center justify-center shrink-0">
            <FileText size={18} strokeWidth={2.2} className="text-[#5B46E8]" />
          </div>
          <h2 className="text-[20px] sm:text-[22px] font-bold text-neutral-900 tracking-tight leading-snug">
            পণ্যের বিবরণ
          </h2>
        </div>

        {isLongContent && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(prev => !prev);
            }}
            aria-label={isExpanded ? "কম বিবরণ দেখুন" : "আরও বিবরণ দেখুন"}
            className="text-neutral-400 hover:text-[#5B46E8] transition-colors p-1.5 rounded-lg cursor-pointer"
          >
            <ChevronDown 
              size={20} 
              strokeWidth={2.4}
              className={`transition-transform duration-300 ease-in-out ${isExpanded ? 'rotate-180 text-[#5B46E8]' : 'text-neutral-400'}`} 
            />
          </button>
        )}
      </div>

      {/* Description Text Container */}
      <div className="relative">
        <div 
          className={`text-[17px] sm:text-[18px] text-neutral-700 leading-[1.75] font-normal break-words transition-all duration-300 ease-in-out ${
            !isExpanded && isLongContent ? 'overflow-hidden line-clamp-3' : 'whitespace-pre-line'
          }`}
          style={
            !isExpanded && isLongContent
              ? {
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }
              : undefined
          }
        >
          {mainText}
        </div>

        {/* Expanded Special Features & Bullet Points Block */}
        {isExpanded && hasFeatures && (
          <div className="mt-3.5 bg-[#F6F5FC] rounded-xl p-3.5 sm:p-4 space-y-2.5 border border-[#ECE9F8] transition-all duration-300 ease-in-out animate-in fade-in">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-[#5B46E8] text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Star size={11} className="fill-white" />
              </div>
              <span className="text-sm sm:text-base font-bold text-[#5B46E8]">
                বিশেষ বৈশিষ্ট্য
              </span>
            </div>

            <div className="space-y-2 pt-1">
              {bulletPoints.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 text-[15px] sm:text-[16px] text-neutral-700 leading-relaxed font-normal">
                  <Check size={16} strokeWidth={2.6} className="text-[#5B46E8] shrink-0 mt-1" />
                  <span className="break-words">{item}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Rounded Action Button: "আরও দেখুন ↓" / "কম দেখুন ↑" */}
      {isLongContent && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            id="toggle-description-btn"
            onClick={() => setIsExpanded(prev => !prev)}
            className="bg-[#F0EEFD] hover:bg-[#E5E0FA] active:scale-95 text-[#5B46E8] font-bold text-sm sm:text-[15px] px-5 py-2 rounded-full inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer shadow-xs"
          >
            <span>{isExpanded ? 'কম দেখুন ↑' : 'আরও দেখুন ↓'}</span>
          </button>
        </div>
      )}
    </section>
  );
});

ProductDescription.displayName = 'ProductDescription';

