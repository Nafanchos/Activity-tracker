import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false, // Отключаем для совместимости со сборкой ONREZA
  partialPrefetching: false, // Отключаем экспериментальный префетчинг
};

export default nextConfig;