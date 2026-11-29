/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        clever: {
          primary: "#0a0a0a", // Đen tuyền tương phản cao (High-Contrast Black)
          primaryHover: "#262626", // Đen xám đậm khi hover
          cyan: "#171717", // Monochrome dark
          dark: "#0a0a0a", // Đen chủ đạo
          darker: "#000000", // Đen tuyệt đối
          accent: "#171717", // Monochrome accent
          gold: "#0a0a0a", // Monochrome primary
          bg: "#ffffff", // Nền trắng tinh khiết
          surface: "#ffffff",
          muted: "#525252", // Xám trung tính rõ nét
          border: "#e5e5e5", // Đường viền xám nhạt sắc nét
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "sans-serif"],
        heading: ["'Montserrat'", "sans-serif"],
        serif: ["'Fraunces'", "serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
    },
  },
  plugins: [],
};
