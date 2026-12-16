import { createCn } from "cn/config";

// Daftarkan token @theme (app/globals.css). Tanpa ini `cn` mengira `text-title-lg` adalah warna
// dan membuangnya saat digabung dengan `text-expense`.
export const cn = createCn({
  extend: {
    theme: {
      text: [
        "display-lg",
        "display-lg-mobile",
        "headline-lg",
        "headline-md",
        "title-lg",
        "title-md",
        "title-sm",
        "body-lg",
        "body-md",
        "body-sm",
        "label-lg",
        "label-md",
        "label-sm",
      ],
      spacing: ["gutter-xs", "gutter-sm", "gutter-md", "gutter-lg", "gutter-xl", "section", "page-margin"],
      shadow: ["card", "fab", "sheet", "dialog"],
    },
  },
});
