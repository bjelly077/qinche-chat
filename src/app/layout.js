export const metadata = {
  title: "秦彻",
  description: "「我在。你找我，什么时候都找得到。」",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#faf6f5",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN" className="h-full">
      <body className="h-full bg-[#faf6f5] text-zinc-800 antialiased">
        {children}
      </body>
    </html>
  );
}
