import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const srcDir = path.join(root, "src");

// 1. Lấy tất cả class selector đã định nghĩa trong globals.css
const cssFile = path.join(root, "src/app/globals.css");
const cssContent = fs.readFileSync(cssFile, "utf8");

// Match .className hoặc #id hoặc [attribute] selectors
const cssSelectorRegex = /(?:^|\}|\n)\s*\.([a-zA-Z0-9_-]+)/g;
const definedClasses = new Set();
let m;
while ((m = cssSelectorRegex.exec(cssContent)) !== null) {
  definedClasses.add(m[1]);
}

// 2. Lấy tất cả CSS custom property định nghĩa trong :root (để biết token có sẵn)
const varRegex = /--([a-zA-Z0-9_-]+)\s*:/g;
const definedVars = new Set();
while ((m = varRegex.exec(cssContent)) !== null) {
  definedVars.add(m[1]);
}

// 2b. Lấy các token từ @theme inline (Tailwind v4) - --color-XXX, --font-XXX, etc.
const themeTokenRegex = /--(?:color|font|radius|shadow|spacing|z-index|width|height|inset|blur|brightness|contrast|drop-shadow|grayscale|hue-rotate|invert|saturate|sepia|backdrop-filter|backdrop-blur|backdrop-brightness|backdrop-contrast|backdrop-grayscale|backdrop-hue-rotate|backdrop-invert|backdrop-opacity|backdrop-saturate|backdrop-sepia|transition|transition-property|transition-timing-function|transition-duration|transition-delay|will-change|content|background|border|box-decoration|box-sizing|break|caption-side|caret|clear|contain|cursor|direction|display|empty-cells|fill|filter|float|force|gap|grid|height|hyphens|image|inset|isolation|justify|left|letter-spacing|line|list|margin|mask|max-height|object|opacity|order|overflow|overscroll|padding|place|pointer-events|position|print|resize|right|row|scroll|stroke|tab-size|table|top|touch|transform|translate|user-select|vertical-align|visibility|whitespace|width|z|sr-only|not-sr-only|absolute|relative|static|fixed|sticky|top|right|bottom|left|visible|invisible|collapse|block|inline-block|inline|flex|inline-flex|grid|inline-grid|contents|hidden|flex-row|flex-col|flex-row-reverse|flex-col-reverse|flex-wrap|flex-wrap-reverse|flex-nowrap|justify-start|justify-end|justify-center|justify-between|justify-around|justify-evenly|items-start|items-end|items-center|items-baseline|items-stretch|content-start|content-end|content-center|content-between|content-around|content-evenly|self-auto|self-start|self-end|self-center|self-stretch|self-baseline|place-items-start|place-items-end|place-items-center|place-content-start|place-content-end|place-content-center|place-content-between|place-content-around|place-content-evenly|overflow-auto|overflow-hidden|overflow-visible|overflow-scroll|scroll-m-|scroll-p-|scroll-snap-|rounding-|border-collapse-|border-spacing-|list-inside|list-outside|placeholder-|caret-|accent-|opacity-|mix-blend-|background-blend-|filter|backdrop-filter|static|relative|absolute|fixed|sticky|inset-|top-|right-|bottom-|left-|z-|order-|col-|row-|grid-flow-|grid-auto-|gap-|place-|justify-items-|align-items-|align-content-|align-self-|justify-self-|float-|clear-|list-style-|placeholder-opacity-|caret-opacity-|appearance-none|pointer-events-none|pointer-events-auto|resize-none|resize-y|resize-x|resize|user-select-none|user-select-auto|user-select-text|user-select-all|break-inside-|break-before-|break-after-|decoration-|box-decoration-|outline-|ring-|ring-offset-|shadow|shadow-inner|shadow-none|backdrop-blur-|backdrop-brightness-|backdrop-contrast-|backdrop-grayscale-|backdrop-hue-rotate-|backdrop-invert-|backdrop-opacity-|backdrop-saturate-|backdrop-sepia-|transition|transition-none|transition-all|transition-colors|transition-opacity|transition-shadow|transition-transform|duration-|delay-|ease-linear|ease-in|ease-out|ease-in-out|animate-none|will-change-|content-|bg-attachment-|bg-clip-|bg-origin-|bg-position-|bg-repeat-|bg-size-|bg-image-|gradient-from-|gradient-via-|gradient-to-|object-contain|object-cover|object-fill|object-none|object-scale-down|ring-inset|ring-offset-|fill-|stroke-|stroke-width-|text-align-|text-indent-|text-decoration-|text-transform-|text-overflow-|text-underline-offset-|font-sans|font-serif|font-mono|font-thin|font-extralight|font-light|font-medium|font-semibold|font-bold|font-extrabold|font-black|h-|w-|min-h-|min-w-|max-h-|max-w-|flex-1|flex-auto|flex-initial|flex-none|shrink-0|shrink|grow-0|grow|basis-|table-auto|table-fixed|caption-top|caption-bottom|columns-|break-before-|break-inside-|break-after-|orphans-|widows-|bg-fixed|bg-local|bg-scroll|rounded-none|rounded-sm|rounded|rounded-md|rounded-lg|rounded-xl|rounded-2xl|rounded-3xl|rounded-full|rounded-t-|rounded-r-|rounded-b-|rounded-l-|rounded-tl-|rounded-tr-|rounded-br-|rounded-bl-|border-0|border|border-x-|border-y-|border-t-|border-r-|border-b-|border-l-|border-collapse|border-separate|cursor-auto|cursor-default|cursor-pointer|cursor-wait|cursor-text|cursor-move|cursor-help|cursor-not-allowed|inset-0|inset-x-0|inset-y-0|top-0|right-0|bottom-0|left-0|z-0|z-10|z-20|z-30|z-40|z-50|order-1|order-2|order-3|order-4|order-5|order-none|order-first|order-last|col-auto|col-span-|col-start-|col-end-|row-auto|row-span-|row-start-|row-end-|flow-row|flow-col|row-dense|col-dense|align-none|align-start|align-end|align-center|align-baseline|align-stretch|place-self-auto|place-self-start|place-self-end|place-self-center|place-self-stretch|list-disc|list-decimal|list-none|rtl|ltr|col-auto|col-span-full|row-auto|row-span-full|h-full|w-full|h-auto|w-auto|h-screen|w-screen|h-min|w-min|h-max|w-max|h-fit|w-fit|placeholder-|sr-only|not-sr-only|line-clamp-none|sanitize-css|sanitize|focus-ring|focus-within|focus-visible|forced-colors-|sanitize-|auto|none|full|screen|fit|max|min|0|px|0\.5|1|1\.5|2|2\.5|3|3\.5|4|5|6|7|8|9|10|11|12|14|16|20|24|28|32|36|40|44|48|52|56|60|64|72|80|96|xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl|line-clamp-none|line-clamp-1|line-clamp-2|line-clamp-3|line-clamp-4|line-clamp-5|line-clamp-6|line-clamp-7|line-clamp-8|line-clamp-9|line-clamp-10|blur-|brightness-|contrast-|drop-shadow-|grayscale-|hue-rotate-|invert-|saturate-|sepia-|filter|backdrop-filter|static|relative|absolute|fixed|sticky|inset-|top-|right-|bottom-|left-|z-|visible|invisible|collapse|block|inline-block|inline|flex|inline-flex|grid|inline-grid|contents|hidden|flex-row|flex-col|flex-wrap|flex-nowrap|justify-start|justify-end|justify-center|justify-between|justify-around|justify-evenly|items-start|items-end|items-center|items-baseline|items-stretch|content-start|content-end|content-center|content-between|content-around|content-evenly|self-auto|self-start|self-end|self-center|self-stretch|self-baseline|overflow-auto|overflow-hidden|overflow-visible|overflow-scroll|overscroll-|overscroll-x-|overscroll-y-|scroll-|scroll-m-|scroll-p-|scroll-snap-|border-collapse|border-separate|list-inside|list-outside|placeholder-opacity-|caret-opacity-|appearance-none|pointer-events-none|pointer-events-auto|resize-none|resize-y|resize-x|resize|user-select-none|user-select-auto|user-select-text|user-select-all|break-inside-|break-before-|break-after-|decoration-|box-decoration-|outline-|ring-|ring-offset-|shadow|shadow-inner|shadow-none|backdrop-blur-|backdrop-brightness-|backdrop-contrast-|backdrop-grayscale-|backdrop-hue-rotate-|backdrop-invert-|backdrop-opacity-|backdrop-saturate-|backdrop-sepia-|transition|transition-none|transition-all|transition-colors|transition-opacity|transition-shadow|transition-transform|duration-|delay-|ease-linear|ease-in|ease-out|ease-in-out|animate-none|will-change-|content-|bg-attachment-|bg-clip-|bg-origin-|bg-position-|bg-repeat-|bg-size-|bg-image-|gradient-from-|gradient-via-|gradient-to-|object-contain|object-cover|object-fill|object-none|object-scale-down|ring-inset|ring-offset-|fill-|stroke-|stroke-width-|text-align-|text-indent-|text-decoration-|text-transform-|text-overflow-|text-underline-offset-|font-sans|font-serif|font-mono|font-thin|font-extralight|font-light|font-medium|font-semibold|font-bold|font-extrabold|font-black|h-|w-|min-h-|min-w-|max-h-|max-w-|flex-1|flex-auto|flex-initial|flex-none|shrink-0|shrink|grow-0|grow|basis-|table-auto|table-fixed|caption-top|caption-bottom|columns-|break-before-|break-inside-|break-after-|orphans-|widows-|bg-fixed|bg-local|bg-scroll|rounded-none|rounded-sm|rounded-md|rounded-lg|rounded-xl|rounded-2xl|rounded-3xl|rounded-full|rounded-t-|rounded-r-|rounded-b-|rounded-l-|rounded-tl-|rounded-tr-|rounded-br-|rounded-bl-|border-0|border|border-x-|border-y-|border-t-|border-r-|border-b-|border-l-|cursor-auto|cursor-default|cursor-pointer|cursor-wait|cursor-text|cursor-move|cursor-help|cursor-not-allowed|inset-0|inset-x-0|inset-y-0|top-0|right-0|bottom-0|left-0|z-0|z-10|z-20|z-30|z-40|z-50|order-1|order-2|order-3|order-4|order-5|order-none|order-first|order-last|col-auto|col-span-|col-start-|col-end-|row-auto|row-span-|row-start-|row-end-|flow-row|flow-col|row-dense|col-dense|align-none|align-start|align-end|align-center|align-baseline|align-stretch|place-self-auto|place-self-start|place-self-end|place-self-center|place-self-stretch|list-disc|list-decimal|list-none):([\w-]+)/g;
const themeTokens = new Set();
while ((m = themeTokenRegex.exec(cssContent)) !== null) {
  themeTokens.add(m[1]);
}

// 3. Quét tất cả className trong các file tsx/ts
const classNameRegex = /className\s*=\s*\{([^}]+)\}|className\s*=\s*["']([^"']+)["']/g;
const foundClasses = new Set();

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(full);
    } else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) {
      const content = fs.readFileSync(full, "utf8");
      let cm;
      while ((cm = classNameRegex.exec(content)) !== null) {
        const classStr = cm[1] ?? cm[2];
        // Chia chuỗi class theo khoảng trắng
        const parts = classStr.split(/\s+/);
        for (const part of parts) {
          const clean = part
            .replace(/['"`]/g, "")
            .replace(/,[^}]*$/, "")
            .replace(/\+.*$/, "") // bỏ phần cộng biến
            .replace(/\$\{[^}]*\}/g, "") // bỏ template literal
            .replace(/\([^)]*\)/, "") // bỏ hàm gọi
            .trim();
          if (!clean || clean.length < 2 || clean.includes("{") || clean.includes("}")) continue;
          // Bỏ qua các token JS không phải class
          if (["!===", "===", "!=", "==", "&&", "||", "className", "null", "undefined", "id", "index", "value", "current", "entry", "rating", "option", "selected", "view", "duration", "onset", "section", "sentenceIndex", "currentStep", "answer", "attempted", "correct", "listening", "hint-button", "break", "ngsl", "!===", ">=", "!==", "(correct", "(opt", "(selected", "))"].includes(clean)) continue;
          // Bỏ qua các chuỗi như variants[variant], sizes[size], card.vi_hint
          if (clean.includes("[") || clean.includes("]") || clean.includes(".")) continue;
          // Tách class có modifier (dark:, hover:, focus:, sm:, md:, lg:, group:, peer:, has-:, not-:)
          // Lấy phần class thực tế sau modifier cuối cùng
          let actualClass = clean;
          const modifierMatch = clean.match(/^(dark|light|hover|focus|active|disabled|even|odd|first|last|only|empty|required|optional|checked|invalid|valid|placeholder-shown|autofill|in-range|out-of-range|read-only|focus-visible|focus-within|motion-safe|motion-reduce|group-hover|peer-hover|has-|not-|sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl):(.+)$/);
          if (modifierMatch) {
            actualClass = modifierMatch[2];
          }
          // Nếu vẫn còn dấu hai chấm (nested modifier), lấy phần cuối cùng
          if (actualClass.includes(":")) {
            const parts2 = actualClass.split(":");
            actualClass = parts2[parts2.length - 1];
          }
          foundClasses.add(actualClass);
        }
      }
    }
  }
}

scanDir(srcDir);

// 4. Lọc ra class mồ côi: không trong definedClasses, không phải Tailwind utility hợp lệ
// Tailwind utility pattern: prefix-values như bg-, text-, border-, gap-, p-, m-, min-h-, etc.
const TAILWIND_UTILITY_PREFIXES = [
  "bg-", "text-", "border-", "gap-", "p-", "m-", "min-h-", "min-w-",
  "max-w-", "flex-", "grid-", "rounded-", "shadow-", "font-", "leading-",
  "tracking-", "space-", "divide-", "ring-", "blur-", "brightness-",
  "contrast-", "drop-shadow-", "grayscale-", "hue-rotate-", "invert-",
  "saturate-", "sepia-", "backdrop-", "transition-", "duration-",
  "ease-", "delay-", "animate-", "appearance-", "backface-",
  "background-", "blur-", "border-", "box-decoration-", "box-sizing-",
  "break-", "caption-side-", "caret-", "clear-", "contain-",
  "content-", "cursor-", "direction-", "display-", "empty-cells-",
  "fill-", "filter-", "float-", "force-", "font-", "gap-", "grid-",
  "height-", "hyphens-", "image-", "inset-", "isolation-", "justify-",
  "left-", "letter-spacing-", "line-", "list-", "margin-", "mask-",
  "max-height-", "object-", "opacity-", "order-", "overflow-",
  "overscroll-", "padding-", "place-", "pointer-events-", "position-",
  "print-", "resize-", "right-", "row-", "scroll-", "stroke-",
  "tab-size-", "table-", "text-", "top-", "touch-", "transform-",
  "translate-", "user-select-", "vertical-align-", "visibility-",
  "whitespace-", "width-", "z-", "sr-only", "not-sr-only",
  "absolute", "relative", "static", "fixed", "sticky",
  "top-0", "right-0", "bottom-0", "left-0", "inset-0",
  "visible", "invisible", "collapse",
  "block", "inline-block", "inline", "flex", "inline-flex",
  "grid", "inline-grid", "contents", "hidden",
  "flex-row", "flex-col", "flex-row-reverse", "flex-col-reverse",
  "flex-wrap", "flex-wrap-reverse", "flex-nowrap",
  "justify-start", "justify-end", "justify-center",
  "justify-between", "justify-around", "justify-evenly",
  "items-start", "items-end", "items-center",
  "items-baseline", "items-stretch",
  "content-start", "content-end", "content-center",
  "content-between", "content-around", "content-evenly",
  "self-auto", "self-start", "self-end", "self-center",
  "self-stretch", "self-baseline",
  "place-items-start", "place-items-end", "place-items-center",
  "place-content-start", "place-content-end", "place-content-center",
  "place-content-between", "place-content-around", "place-content-evenly",
  "overflow-auto", "overflow-hidden", "overflow-visible",
  "overflow-scroll", "overflow-x-auto", "overflow-y-auto",
  "scroll-m-", "scroll-p-", "scroll-snap-",
  "rounding-", "border-collapse-", "border-spacing-",
  "list-inside", "list-outside",
  "placeholder-", "caret-", "accent-",
  "opacity-", "mix-blend-", "background-blend-",
  "filter", "backdrop-filter",
  "static", "relative", "absolute", "fixed", "sticky",
  "inset-", "top-", "right-", "bottom-", "left-",
  "z-", "order-",
  "col-", "row-", "grid-flow-", "grid-auto-",
  "gap-", "place-", "justify-items-", "align-items-",
  "align-content-", "align-self-", "justify-self-",
  "float-", "clear-",
  "list-style-", "placeholder-opacity-", "caret-opacity-",
  "appearance-none",
  "pointer-events-none", "pointer-events-auto",
  "resize-none", "resize-y", "resize-x", "resize",
  "user-select-none", "user-select-auto", "user-select-text",
  "user-select-all",
  "break-inside-", "break-before-", "break-after-",
  "decoration-", "box-decoration-",
  "outline-", "ring-", "ring-offset-",
  "shadow", "shadow-sm", "shadow-md", "shadow-lg", "shadow-xl", "shadow-2xl",
  "shadow-inner", "shadow-none",
  "backdrop-blur-", "backdrop-brightness-", "backdrop-contrast-",
  "backdrop-grayscale-", "backdrop-hue-rotate-", "backdrop-invert-",
  "backdrop-opacity-", "backdrop-saturate-", "backdrop-sepia-",
  "transition", "transition-none", "transition-all",
  "transition-colors", "transition-opacity", "transition-shadow",
  "transition-transform", "duration-", "delay-",
  "ease-linear", "ease-in", "ease-out", "ease-in-out",
  "animate-none", "animate-", "will-change-",
  "content-", "bg-", "bg-attachment-", "bg-clip-", "bg-origin-",
  "bg-position-", "bg-repeat-", "bg-size-", "bg-image-",
  "gradient-from-", "gradient-via-", "gradient-to-",
  "object-contain", "object-cover", "object-fill", "object-none",
  "object-scale-down",
  "focus-ring", "focus-visible", "focus-within",
  "ring-inset", "ring-offset-",
  "fill-", "stroke-", "stroke-width-",
  "text-align-", "text-indent-", "text-decoration-",
  "text-transform-", "text-overflow-", "text-underline-offset-",
  "uppercase", "lowercase", "capitalize", "normal-case",
  "italic", "not-italic", "underline", "overline", "line-through",
  "no-underline", "font-sans", "font-serif", "font-mono",
  "font-thin", "font-extralight", "font-light", "font-medium",
  "font-semibold", "font-bold", "font-extrabold", "font-black",
  "h-", "w-", "min-h-", "min-w-", "max-h-", "max-w-",
  "flex-1", "flex-auto", "flex-initial", "flex-none",
  "shrink-0", "shrink", "grow-0", "grow",
  "basis-", "table-auto", "table-fixed",
  "caption-top", "caption-bottom",
  "h-0", "w-0", "h-full", "w-full", "h-auto", "w-auto",
  "h-screen", "w-screen", "h-min", "w-min", "h-max", "w-max",
  "h-fit", "w-fit", "placeholder-",
  "sr-only", "not-sr-only",
  "rtl", "ltr",
  "list-disc", "list-decimal", "list-none",
  "columns-", "break-before-", "break-inside-", "break-after-",
  "orphans-", "widows-",
  "line-clamp-",
  "bg-fixed", "bg-local", "bg-scroll",
  "rounded-none", "rounded-sm", "rounded", "rounded-md",
  "rounded-lg", "rounded-xl", "rounded-2xl", "rounded-3xl",
  "rounded-full", "rounded-t-", "rounded-r-", "rounded-b-",
  "rounded-l-", "rounded-tl-", "rounded-tr-", "rounded-br-",
  "rounded-bl-",
  "border-0", "border", "border-x-", "border-y-", "border-t-",
  "border-r-", "border-b-", "border-l-",
  "border-collapse", "border-separate",
  "cursor-auto", "cursor-default", "cursor-pointer", "cursor-wait",
  "cursor-text", "cursor-move", "cursor-help", "cursor-not-allowed",
  "static", "relative", "absolute", "fixed", "sticky",
  "inset-0", "inset-x-0", "inset-y-0",
  "top-0", "right-0", "bottom-0", "left-0",
  "z-0", "z-10", "z-20", "z-30", "z-40", "z-50",
  "order-1", "order-2", "order-3", "order-4", "order-5",
  "order-none", "order-first", "order-last",
  "col-auto", "col-span-", "col-start-", "col-end-",
  "row-auto", "row-span-", "row-start-", "row-end-",
  "flow-row", "flow-col", "row-dense", "col-dense",
  "align-none", "align-start", "align-end", "align-center",
  "align-baseline", "align-stretch",
  "place-self-auto", "place-self-start", "place-self-end",
  "place-self-center", "place-self-stretch",
  "justify-items-start", "justify-items-end", "justify-items-center",
  "justify-items-stretch", "content-items-start", "content-items-end",
  "place-items-start", "place-items-end", "place-items-center",
  "place-items-stretch", "content-start", "content-end",
  "content-center", "content-between", "content-around",
  "content-evenly", "content-baseline", "content-stretch",
  "place-content-start", "place-content-end", "place-content-center",
  "place-content-between", "place-content-around",
  "place-content-evenly", "gap-", "gap-x-", "gap-y-",
  "space-x-", "space-y-", "space-x-reverse", "space-y-reverse",
  "divide-x-", "divide-y-", "divide-x-reverse", "divide-y-reverse",
  "divide-solid", "divide-dashed", "divide-dotted", "divide-double",
  "divide-none",
  "place-self-auto", "place-self-start", "place-self-end",
  "place-self-center", "place-self-stretch",
  "stroke-", "stroke-width-",
  "p-", "px-", "py-", "pt-", "pr-", "pb-", "pl-",
  "m-", "mx-", "my-", "mt-", "mr-", "mb-", "ml-",
  "min-h-", "min-w-", "max-h-", "max-w-",
  "font-", "text-", "leading-", "tracking-",
  "capitalize", "uppercase", "lowercase", "normal-case",
  "italic", "not-italic", "underline", "overline",
  "line-through", "no-underline",
  "list-", "placeholder-", "caret-",
  "opacity-", "mix-blend-", "background-blend-",
  "outline-", "outline-offset-",
  "ring-", "ring-offset-", "ring-opacity-",
  "shadow-", "ring-shadow-",
  "decoration-", "decoration-color-", "decoration-style-",
  "decoration-line-", "decoration-thickness-",
  "bg-", "bg-opacity-", "bg-blend-",
  "object-", "object-position-",
  "accent-", "appearance-",
  "backdrop-filter", "backdrop-blur-", "backdrop-brightness-",
  "backdrop-contrast-", "backdrop-grayscale-", "backdrop-hue-rotate-",
  "backdrop-invert-", "backdrop-opacity-", "backdrop-saturate-",
  "backdrop-sepia-",
  "transition-", "transition-property-", "transition-timing-function-",
  "transition-duration-", "transition-delay-",
  "will-change-",
  "content-",
  "focus-ring", "focus-within", "focus-visible",
  "forced-colors-",
  "sanitize-",
  "auto", "none", "full", "screen", "fit", "max", "min",
  "0", "px", "0.5", "1", "1.5", "2", "2.5", "3", "3.5", "4",
  "5", "6", "7", "8", "9", "10", "11", "12", "14", "16", "20",
  "24", "28", "32", "36", "40", "44", "48", "52", "56", "60",
  "64", "72", "80", "96",
  "xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl",
  "6xl", "7xl", "8xl", "9xl",
  "line-clamp-none", "line-clamp-1", "line-clamp-2",
  "line-clamp-3", "line-clamp-4", "line-clamp-5", "line-clamp-6",
  "line-clamp-7", "line-clamp-8", "line-clamp-9", "line-clamp-10",
  "blur-", "brightness-", "contrast-", "drop-shadow-",
  "grayscale-", "hue-rotate-", "invert-", "saturate-", "sepia-",
  "filter", "backdrop-filter",
  "static", "relative", "absolute", "fixed", "sticky",
  "inset-", "top-", "right-", "bottom-", "left-", "z-",
  "visible", "invisible", "collapse",
  "block", "inline-block", "inline", "flex", "inline-flex",
  "grid", "inline-grid", "contents", "hidden",
  "flex-row", "flex-col", "flex-wrap", "flex-nowrap",
  "justify-start", "justify-end", "justify-center",
  "justify-between", "justify-around", "justify-evenly",
  "items-start", "items-end", "items-center", "items-baseline",
  "items-stretch", "content-start", "content-end",
  "content-center", "content-between", "content-around",
  "content-evenly", "self-auto", "self-start", "self-end",
  "self-center", "self-stretch", "self-baseline",
  "overflow-auto", "overflow-hidden", "overflow-visible",
  "overflow-scroll", "overflow-x-", "overflow-y-",
  "overscroll-", "overscroll-x-", "overscroll-y-",
  "scroll-", "scroll-m-", "scroll-p-", "scroll-snap-",
  "border-collapse", "border-separate",
  "list-inside", "list-outside",
  "placeholder-opacity-", "caret-opacity-",
  "appearance-none",
  "pointer-events-none", "pointer-events-auto",
  "resize-none", "resize-y", "resize-x", "resize",
  "user-select-none", "user-select-auto", "user-select-text",
  "user-select-all",
  "break-inside-", "break-before-", "break-after-",
  "decoration-", "box-decoration-",
  "outline-", "ring-", "ring-offset-",
  "shadow", "shadow-inner", "shadow-none",
  "backdrop-blur-", "backdrop-brightness-", "backdrop-contrast-",
  "backdrop-grayscale-", "backdrop-hue-rotate-", "backdrop-invert-",
  "backdrop-opacity-", "backdrop-saturate-", "backdrop-sepia-",
  "transition", "transition-none", "transition-all",
  "transition-colors", "transition-opacity", "transition-shadow",
  "transition-transform", "duration-", "delay-",
  "ease-linear", "ease-in", "ease-out", "ease-in-out",
  "animate-none", "will-change-",
  "content-",
  "bg-attachment-", "bg-clip-", "bg-origin-",
  "bg-position-", "bg-repeat-", "bg-size-", "bg-image-",
  "gradient-from-", "gradient-via-", "gradient-to-",
  "object-contain", "object-cover", "object-fill", "object-none",
  "object-scale-down",
  "ring-inset", "ring-offset-",
  "fill-", "stroke-", "stroke-width-",
  "text-align-", "text-indent-", "text-decoration-",
  "text-transform-", "text-overflow-", "text-underline-offset-",
  "font-sans", "font-serif", "font-mono",
  "font-thin", "font-extralight", "font-light", "font-medium",
  "font-semibold", "font-bold", "font-extrabold", "font-black",
  "h-", "w-", "min-h-", "min-w-", "max-h-", "max-w-",
  "flex-1", "flex-auto", "flex-initial", "flex-none",
  "shrink-0", "shrink", "grow-0", "grow", "basis-",
  "table-auto", "table-fixed", "caption-top", "caption-bottom",
  "columns-", "break-before-", "break-inside-", "break-after-",
  "orphans-", "widows-",
  "bg-fixed", "bg-local", "bg-scroll",
  "rounded-none", "rounded-sm", "rounded-md",
  "rounded-lg", "rounded-xl", "rounded-2xl", "rounded-3xl",
  "rounded-full", "rounded-t-", "rounded-r-", "rounded-b-",
  "rounded-l-", "rounded-tl-", "rounded-tr-", "rounded-br-",
  "rounded-bl-",
  "border-0", "border", "border-x-", "border-y-", "border-t-",
  "border-r-", "border-b-", "border-l-",
  "cursor-auto", "cursor-default", "cursor-pointer", "cursor-wait",
  "cursor-text", "cursor-move", "cursor-help", "cursor-not-allowed",
  "inset-0", "inset-x-0", "inset-y-0",
  "top-0", "right-0", "bottom-0", "left-0",
  "z-0", "z-10", "z-20", "z-30", "z-40", "z-50",
  "order-1", "order-2", "order-3", "order-4", "order-5",
  "order-none", "order-first", "order-last",
  "col-auto", "col-span-", "col-start-", "col-end-",
  "row-auto", "row-span-", "row-start-", "row-end-",
  "flow-row", "flow-col", "row-dense", "col-dense",
  "align-none", "align-start", "align-end", "align-center",
  "align-baseline", "align-stretch",
  "place-self-auto", "place-self-start", "place-self-end",
  "place-self-center", "place-self-stretch",
  "list-disc", "list-decimal", "list-none",
];

// Một class được coi là hợp lệ nếu:
// 1. Trong definedClasses (đã định nghĩa trong globals.css)
// 2. Hoặc bắt đầu bằng một tiền tố Tailwind utility và suffix là một token CSS có sẵn (--surface → bg-surface)
// 3. Hoặc là một class Tailwind thuần (không có tiền tố, như "flex", "hidden", "full")
function isValidTailwindClass(className) {
  // Kiểm tra các class đơn lẻ không có tiền tố (utility thuần)
  const PURE_CLASSES = new Set([
    "flex", "inline-flex", "block", "inline-block", "inline", "grid",
    "inline-grid", "contents", "hidden", "visible", "invisible",
    "collapse", "absolute", "relative", "static", "fixed", "sticky",
    "wrap", "wrap-reverse", "nowrap", "row", "row-reverse", "col",
    "col-reverse", "auto", "items-start", "items-end", "items-center",
    "items-baseline", "items-stretch", "justify-start", "justify-end",
    "justify-center", "justify-between", "justify-around",
    "justify-evenly", "content-start", "content-end", "content-center",
    "content-between", "content-around", "content-evenly",
    "self-auto", "self-start", "self-end", "self-center", "self-stretch",
    "self-baseline", "place-self-auto", "place-self-start",
    "place-self-end", "place-self-center", "place-self-stretch",
    "overflow-auto", "overflow-hidden", "overflow-visible",
    "overflow-scroll", "scroll", "no-scrollbar",
    "uppercase", "lowercase", "capitalize", "normal-case",
    "italic", "not-italic", "underline", "overline", "line-through",
    "no-underline", "font-sans", "font-serif", "font-mono",
    "shrink", "shrink-0", "grow", "grow-0", "whitespace-normal",
    "whitespace-nowrap", "whitespace-pre", "whitespace-pre-line",
    "whitespace-pre-wrap", "break-words", "break-normal",
    "rounded-full", "rounded-none", "border-0", "border",
    "border-collapse", "border-separate", "cursor-auto",
    "cursor-default", "cursor-pointer", "cursor-wait", "cursor-text",
    "cursor-move", "cursor-help", "cursor-not-allowed",
    "list-inside", "list-outside", "appearance-none",
    "pointer-events-none", "pointer-events-auto",
    "resize-none", "resize-y", "resize-x", "resize",
    "user-select-none", "user-select-auto", "user-select-text",
    "user-select-all", "placeholder-opacity-",
    "break-inside-auto", "break-inside-avoid", "break-inside-avoid-page",
    "break-inside-avoid-column", "break-before-auto", "break-before-avoid",
    "break-before-left", "break-before-right", "break-before-page",
    "break-before-column", "break-after-auto", "break-after-avoid",
    "break-after-left", "break-after-right", "break-after-page",
    "break-after-column", "float-start", "float-end", "float-none",
    "clear-start", "clear-end", "clear-both", "clear-none",
    "table-auto", "table-fixed", "caption-top", "caption-bottom",
    "flow-row", "flow-column", "row-dense", "column-dense",
    "align-none", "align-start", "align-end", "align-center",
    "align-baseline", "align-stretch", "justify-items-start",
    "justify-items-end", "justify-items-center", "justify-items-stretch",
    "place-items-start", "place-items-end", "place-items-center",
    "place-items-stretch", "content-items-start", "content-items-end",
    "content-items-center", "content-items-baseline", "content-items-stretch",
    "place-content-start", "place-content-end", "place-content-center",
    "place-content-between", "place-content-around", "place-content-evenly",
    "place-content-baseline", "place-content-stretch",
    "divide-x-reverse", "divide-y-reverse", "divide-solid",
    "divide-dashed", "divide-dotted", "divide-double", "divide-none",
    "bg-fixed", "bg-local", "bg-scroll", "object-contain", "object-cover",
    "object-fill", "object-none", "object-scale-down",
    "ring-inset", "shadow-inner", "shadow-none",
    "italic", "not-italic", "uppercase", "lowercase",
    "capitalize", "normal-case", "underline", "overline",
    "line-through", "no-underline", "font-sans", "font-serif", "font-mono",
    "list-disc", "list-decimal", "list-none",
    "rtl", "ltr",
    "col-auto", "col-span-full", "row-auto", "row-span-full",
    "h-full", "w-full", "h-auto", "w-auto", "h-screen", "w-screen",
    "h-min", "w-min", "h-max", "w-max", "h-fit", "w-fit",
    "focus-ring", "focus-within", "focus-visible",
    "sanitize-css", "sanitize",
    "sr-only", "not-sr-only",
    "line-clamp-none",
    "text-center", "text-left", "text-right", "text-justify",
    "tracking-tight", "tracking-normal", "tracking-wide", "tracking-wider",
    "tracking-widest", "border-b", "border-t", "border-r", "border-l",
    "border-x", "border-y", "max-w-md", "max-w-lg", "max-w-xl",
    "max-w-2xl", "max-w-3xl", "max-w-4xl", "max-w-5xl", "max-w-6xl",
    "max-w-7xl",
  ]);

  if (PURE_CLASSES.has(className)) return true;

  // Kiểm tra tiền tố Tailwind hợp lệ - nếu suffix là một token CSS (definedVars hoặc themeTokens) thì hợp lệ
  for (const prefix of TAILWIND_UTILITY_PREFIXES) {
    if (className.startsWith(prefix)) {
      const suffix = className.slice(prefix.length);
      if (suffix.length === 0) return true;
      // Numeric suffix
      if (/^\d+(\.\d+)?$/.test(suffix)) return true;
      if (/^\d+\/\d+$/.test(suffix)) return true;
      // Opacity syntax: bg-black/40, text-white/50, etc.
      if (/^\w+\/\d+(\.\d+)?$/.test(suffix)) return true;
      // Color + number: teal-400, blue-600, etc.
      if (/^[a-z]+-\d+$/.test(suffix)) return true;
      // Keyword suffix
      if (/^(full|auto|screen|min|max|fit|px|0|xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl|none|initial|inherit|current|transparent|black|white|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|opacity-[\d]+)$/.test(suffix)) return true;
      // Modifier-prefixed classes (sm:, dark:, hover:, etc.)
      if (/^(sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl):/.test(className)) return true;
      if (/^(dark|light|hover|focus|active|disabled|even|odd|first|last|only|empty|required|optional|checked|invalid|valid|placeholder-shown|autofill|in-range|out-of-range|read-only|focus-visible|focus-within|motion-safe|motion-reduce|group-hover|peer-hover|has-|not-):/.test(className)) return true;
      // Suffix matches a CSS custom property token (--surface → bg-surface)
      if (definedVars.has(suffix)) return true;
      // Suffix matches a @theme inline token (--color-teal-400 → bg-teal-400)
      if (themeTokens.has(suffix)) return true;
    }
  }

  return false;
}

const orphanClasses = [];
for (const cls of foundClasses) {
  if (!definedClasses.has(cls) && !isValidTailwindClass(cls)) {
    orphanClasses.push(cls);
  }
}

console.log("=== KẾT QUẢ KIỂM TRA CSS CLASS ===");
console.log("Tổng class selector đã định nghĩa trong globals.css:", definedClasses.size);
console.log("Tổng className tìm thấy trong src:", foundClasses.size);
console.log("Class mồ côi (không định nghĩa + không phải Tailwind utility):", orphanClasses.length);
console.log("");
if (orphanClasses.length > 0) {
  console.log("DANH SÁCH CLASS MÒ CÔI:");
  orphanClasses.sort().forEach((c) => console.log("  - " + c));
} else {
  console.log("Không có class mồ côi nào.");
}

process.exit(orphanClasses.length > 0 ? 1 : 0);
