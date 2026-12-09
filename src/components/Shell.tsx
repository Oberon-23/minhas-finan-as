"use client";
import { usePathname } from "next/navigation";

/** Moldura da página: o Resumo usa um painel mais largo em telas grandes; as demais telas ficam mais estreitas, para leitura. */
export default function Shell({ children }: { children: React.ReactNode }) {
  const wide = usePathname() === "/";
  return (
    <div className={`mx-auto min-h-dvh max-w-md px-4 pb-40 pt-4 md:ml-60 md:max-w-5xl md:px-10 md:pb-24 md:pt-8 ${wide ? "xl:max-w-[84rem] xl:pr-10" : ""}`}>
      {children}
    </div>
  );
}
